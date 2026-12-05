import test from "node:test";
import assert from "node:assert/strict";
import * as store from "../js/notebookStore.js";
import { completion, filterItems, notebookMatches, totals, itinerary, searchItems, tripData, money } from "../js/notebookModel.js";
import { addDays, validDate } from "../js/calendar.js";
import { dayOptions, noteMarkup, readFields } from "../js/components/notebookEditor.js";

class MemoryStorage {
  records = new Map();
  getItem(key) { return this.records.get(key) ?? null; }
  setItem(key, value) {
    if (key === this.failKey) throw new Error("QuotaExceededError");
    this.records.set(key, String(value));
  }
}

function fresh(fields = {}) {
  globalThis.localStorage = new MemoryStorage();
  return store.saveTrip({ name: "Giappone", startDate: "", endDate: "", currency: "EUR", ...fields });
}
const view = trip => tripData(store.getData(), trip.id);

test("A–G: minimal trip, groups, inline records, checkbox filters and local notes", () => {
  const trip = fresh();
  const group = store.saveGroup(trip.id, "Valigia");
  const other = store.saveGroup(trip.id, "Documenti");
  const items = ["Passaporto", "Caricabatterie", "Power bank", "Adattatore"].map(title =>
    store.saveItem(trip.id, { title, groupId: group.id, hasCheckbox: true }));
  store.toggleItem(trip.id, items[0].id);
  store.toggleItem(trip.id, items[1].id);
  const note = store.saveItem(trip.id, { title: "Informazioni", notes: "Riga A\n- [x] Locale", groupId: group.id });
  assert.deepEqual(completion(view(trip).items), { total: 4, done: 2 });
  assert.equal(filterItems(view(trip).items, "todo").length, 2);
  assert.equal(filterItems(view(trip).items, "done").length, 2);
  assert.equal(filterItems(view(trip).items, "all").length, 5);
  assert.match(noteMarkup(note.notes, note.id), /note-tick/);
  store.saveGroup(trip.id, "Bagaglio", group.id);
  store.moveGroup(trip.id, other.id, -1);
  assert.equal(view(trip).groups.find(group => group.id === other.id).order, 0);
  store.saveItem(trip.id, { groupId: other.id }, note.id);
  assert.equal(searchItems(view(trip).items, view(trip).groups, "Documenti")[0].id, note.id);
  store.removeGroup(trip.id, other.id);
  assert.equal(view(trip).items.find(item => item.id === note.id).groupId, null);
});

test("H–J: single ledger, exact reconciliation and independent checkbox", () => {
  const trip = fresh({ startDate: "2027-02-12", endDate: "2027-02-16" });
  const hotel = store.saveItem(trip.id, { title: "Hotel", date: trip.startDate, endDate: trip.endDate, cost: 48000, paid: 20000, hasCheckbox: true });
  store.saveItem(trip.id, { title: "Volo", cost: 24000, paid: 24000 });
  store.saveItem(trip.id, { title: "Louvre", cost: 4400, paid: 0 });
  store.saveItem(trip.id, { title: "Transfer", cost: 3500 });
  assert.deepEqual(totals(view(trip).items, trip)[0], { currency: "EUR", total: 79900, paid: 44000, due: 32400, unknown: 3500 });
  assert.equal(itinerary(trip, view(trip)).days.flatMap(day => day.events).filter(event => event.item.id === hotel.id).length, 2);
  store.toggleItem(trip.id, hotel.id);
  assert.equal(view(trip).items.find(item => item.id === hotel.id).paid, 20000);
  const saved = store.saveItem(trip.id, { paid: 48000 }, hotel.id);
  assert.equal(saved.checked, true);
  assert.throws(() => store.saveItem(trip.id, { cost: 100 }, hotel.id), /pagato/);
  assert.equal(view(trip).items.find(item => item.id === hotel.id).cost, 48000);
});

test("K–N: dated and draft days, stable attachments, place edits and out-of-range preservation", () => {
  let trip = fresh();
  const tokyo = store.saveDay(trip.id, 0, "Tokyo");
  store.saveDay(trip.id, 1, "Tokyo");
  const kyoto = store.saveDay(trip.id, 2, "Kyoto");
  const journey = store.saveItem(trip.id, { title: "Treno", dayId: kyoto.id, time: "09:30" });
  store.saveItem(trip.id, { title: "Idea", itinerary: true });
  store.saveItem(trip.id, { title: "Passaporto", hasCheckbox: true });
  assert.equal(itinerary(trip, view(trip)).days[2].events[0].item.id, journey.id);
  assert.deepEqual(itinerary(trip, view(trip)).ideas.map(item => item.title), ["Idea"]);
  store.moveDay(trip.id, kyoto.id, -1);
  assert.equal(itinerary(trip, view(trip)).days[1].events[0].item.id, journey.id);
  trip = store.saveTrip({ startDate: "2028-02-28", endDate: "2028-02-28" }, trip.id);
  const result = itinerary(trip, view(trip));
  assert.equal(result.days.find(day => day.day?.id === kyoto.id).date, "2028-02-29");
  assert.equal(result.days.find(day => day.day?.id === kyoto.id).outside, true);
  assert.equal(result.days[0].day.id, tokyo.id);
  assert.equal(addDays("2028-02-29", 1), "2028-03-01");
  assert.equal(validDate("2027-02-29"), false);
  assert.throws(() => store.saveItem(trip.id, { title: "A", date: "2028-02-31" }), /data/);
  assert.throws(() => store.saveItem(trip.id, { title: "A", date: "2028-02-29", endDate: "2028-02-28" }), /fine/);
});

test("O–Q: search, group references, cross-trip isolation and deletion", () => {
  const trip = fresh();
  const other = store.saveTrip({ name: "Roma", startDate: "", endDate: "", currency: "EUR" });
  const group = store.saveGroup(other.id, "Prenotazioni");
  const saved = store.saveItem(trip.id, { title: "Museo", date: "2027-02-13", cost: 3500, notes: "Réf BOOK-42" });
  assert.equal(searchItems(view(trip).items, [], "ref book-42")[0].id, saved.id);
  assert.equal(searchItems(view(other).items, [], "BOOK-42").length, 0);
  assert.throws(() => store.saveItem(trip.id, { groupId: group.id }, saved.id), /gruppo/);
  assert.throws(() => store.removeItem(other.id, saved.id), /disponibile/);
  store.removeItem(trip.id, saved.id);
  assert.equal(itinerary(trip, view(trip)).days.length, 0);
  assert.deepEqual(totals(view(trip).items, trip), []);
});

const historical = {
  trips: [{ id: "p", name: "Parigi", currency: "EUR", destinations: [{ id: "dest", name: "Parigi", hotel: "Storico", extra: true }] }],
  flights: [{ id: "f", tripId: "p", from: "Napoli", to: "Parigi", airline: "AF", bookingNumber: "CODE", departureDate: "2027-02-12", arrivalDate: "2027-02-12",
    arrivalTime: "14:00", stopover: { location: "Roma", date: "2027-02-12", time: "11:30", extra: 7 }, cost: 240, paymentStatus: "paid" }],
  stays: [{ id: "s", tripId: "p", structureName: "Hotel", checkInDate: "2027-02-12", checkOutDate: "2027-02-16", cost: 480, paidAmount: 200, paymentStatus: "partial" }],
  activities: [{ id: "a", tripId: "p", name: "Louvre", cost: 44, paymentStatus: "unpaid" }],
  expenses: [{ id: "e", tripId: "p", name: "Transfer", amount: 35, currency: "USD" }, { id: "link", tripId: "p", name: "Copia", amount: 240, sourceType: "flights", sourceId: "f" }],
  checklistItems: [{ id: "c", tripId: "p", title: "Pronto", completed: true, dueDate: "2027-02-11" }],
  notes: [{ id: "n", tripId: "p", title: "Note", content: "Contenuto" }, { id: "orphan", tripId: "missing", title: "Orfana" }],
  timelineItems: [{ id: "event", tripId: "p", title: "Manuale", date: "2027-02-13", cost: 44 }],
  extraRoot: { preserve: true }
};

test("R–S: v1/v2 migrations retain originals, options, orphans and currency, then round-trip", () => {
  globalThis.localStorage = new MemoryStorage();
  const raw = JSON.stringify(historical);
  localStorage.setItem("odysseus:data", raw);
  const migrated = store.getData();
  assert.equal(localStorage.getItem("odysseus:data"), raw);
  assert.deepEqual(store.getData(), migrated);
  assert.equal(migrated.legacyExtras.extraRoot.preserve, true);
  assert.equal(migrated.items.find(item => item.id === "f").legacy.values.stopover.extra, 7);
  assert.equal(migrated.items.find(item => item.id === "link").cost, null);
  assert.equal(migrated.items.find(item => item.id === "event").cost, null);
  assert.equal(migrated.items.find(item => item.id === "orphan").tripId, "missing");
  assert.equal(migrated.items.find(item => item.id === "c").checked, true);
  assert.match(migrated.items.find(item => item.id === "c").notes, /Scadenza/);
  assert.equal(migrated.items.find(item => item.id === "c").date, "");
  const expenses = totals(view(migrated.trips[0]).items, migrated.trips[0]);
  assert.deepEqual(expenses.find(x => x.currency === "EUR"), { currency: "EUR", total: 76400, paid: 44000, due: 32400, unknown: 0 });
  assert.equal(expenses.find(x => x.currency === "USD").unknown, 3500);
  const v2 = store.decodeBackup({ app: "Ithaca", version: 2, data: { ...historical, schemaVersion: 2 } });
  assert.equal(v2.items.length, migrated.items.length);
  const backup = store.backupPayload();
  const decoded = store.decodeBackup(JSON.stringify(backup));
  assert.deepEqual(decoded, backup.data);
  store.importBackup(decoded);
  assert.deepEqual(store.getData(), migrated);
  assert.equal(JSON.parse(localStorage.getItem(store.BACKUP_KEY)).schemaVersion, 4);
});

test("invalid import or quota failure leaves current data byte-for-byte unchanged", () => {
  fresh();
  const current = localStorage.getItem(store.STORAGE_KEY);
  assert.throws(() => store.decodeBackup("{"), /JSON/);
  assert.throws(() => store.decodeBackup({ version: 5, data: { trips: [] } }), /Versione/);
  const candidate = store.decodeBackup({ version: 1, data: historical });
  localStorage.failKey = store.STORAGE_KEY;
  assert.throws(() => store.importBackup(candidate), /Salvataggio/);
  assert.equal(localStorage.getItem(store.STORAGE_KEY), current);
});

test("payment distinguishes null and zero, accepts decimal comma and validates precision", () => {
  assert.equal(money(""), null);
  assert.equal(money("0"), 0);
  assert.equal(money("1,01"), 101);
  for (const bad of ["-1", "1.001", "1e2", "xyz"]) assert.throws(() => money(bad));
  let trip = fresh();
  store.saveItem(trip.id, { title: "Gratis", cost: 0, paid: null });
  store.saveItem(trip.id, { title: "Pagato", cost: 1000, paid: 1000 });
  trip = store.saveTrip({ currency: "USD" }, trip.id);
  assert.equal(totals(view(trip).items, trip)[0].currency, "EUR");
});

test("notes escape text and only make web URLs clickable", () => {
  const markup = noteMarkup('<script>x</script>\nhttps://example.com/a?q=1&x=2\njavascript:alert(1)\n- [x] Test', "safe");
  assert.doesNotMatch(markup, /<script|href="javascript/);
  assert.match(markup, /href="https:\/\/example\.com\/a\?q=1&amp;x=2"/);
  assert.match(markup, /note-tick.*checked/);
});

test("search reaches notes even when the previous view was filtered to tasks", () => {
  const trip = fresh();
  const note = store.saveItem(trip.id, { title: "Soggiorno", notes: "Réf HÔTEL-42" });
  const task = store.saveItem(trip.id, { title: "Prenotare", hasCheckbox: true });
  const { items, groups } = view(trip);
  assert.deepEqual(notebookMatches(items, groups, { filter: "todo", query: "hotel-42" }).map(item => item.id), [note.id]);
  assert.deepEqual(notebookMatches(items, groups, { filter: "todo", query: "" }).map(item => item.id), [task.id]);
});

test("calendar choices cover unsaved days through month/year boundaries and preserve named day IDs", () => {
  const trip = fresh({ startDate: "2027-12-31", endDate: "2028-01-02" });
  const day = store.saveDay(trip.id, 1, "Kyoto");
  assert.deepEqual(dayOptions(trip, view(trip).days).map(option => option.value),
    ["date:2027-12-31", "day:" + day.id, "date:2028-01-02"]);
});

test("same-day end times appear once and impossible time ranges are rejected", () => {
  const trip = fresh({ startDate: "2027-10-12", endDate: "2027-10-12" });
  const times = { date: trip.startDate, endDate: trip.startDate, time: "09:00", endTime: "10:00" };
  store.saveItem(trip.id, { title: "Tour", ...times });
  assert.throws(() => store.saveItem(trip.id, { title: "Tour", ...times, endTime: "08:00" }), /ora di fine/);
  assert.deepEqual(itinerary(trip, view(trip)).days[0].events.map(event => event.time), ["09:00", "10:00"]);
});

test("a full archive cannot be replaced without recovering its previous copy", () => {
  fresh();
  const raw = localStorage.getItem(store.STORAGE_KEY);
  localStorage.failKey = store.BACKUP_KEY;
  assert.throws(() => store.importBackup(store.decodeBackup({ version: 1, data: historical })), /Spazio insufficiente/);
  assert.equal(localStorage.getItem(store.STORAGE_KEY), raw);
});

test("editing a paid cost keeps the recorded payment until explicitly changed", () => {
  const NativeFormData = globalThis.FormData;
  globalThis.FormData = class {
    constructor(form) { return new Map(Object.entries(form.fields)); }
  };
  const form = {
    dataset: { originalPaid: "20000", originalMode: "paid" },
    fields: { title: "Test", cost: "250", payment: "paid" }
  };
  try {
    assert.equal(readFields(form).paid, 20000);
    form.fields.cost = "";
    form.fields.payment = "unknown";
    assert.throws(() => readFields(form), /rimuovere/);
    form.dataset.paymentTouched = "true";
    assert.equal(readFields(form).paid, null);
    assert.equal(readFields(form).cost, null);
  } finally { globalThis.FormData = NativeFormData; }
});
