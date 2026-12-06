import test from "node:test";
import assert from "node:assert/strict";
import * as store from "../js/notebookStore.js";
import { itinerary, totals, tripData, searchItems } from "../js/notebookModel.js";
import { boardLabel, overviewStatus, recentNotes } from "../js/tripDetails.js";
import { renderOverview } from "../js/views/tripOverview.js";
import { notebookResults, renderExpenses } from "../js/views/notebookViews.js";
import { categoryChoices } from "../js/components/addMenu.js";

class Storage {
  records = new Map();
  getItem(key) { return this.records.get(key) ?? null; }
  setItem(key, value) {
    if (key === this.failKey) throw new Error("QuotaExceededError");
    this.records.set(key, String(value));
  }
}

function fixture() {
  globalThis.localStorage = new Storage();
  const trip = store.saveTrip({ name: "Giappone", currency: "EUR", startDate: "2027-10-12", endDate: "2027-10-24" });
  return trip;
}
const view = trip => tripData(store.getData(), trip.id);

test("A–D: normalized catalog reuse is transactional and category notes remain trip-local", () => {
  const first = fixture();
  const second = store.saveTrip({ name: "Parigi", currency: "EUR", startDate: "", endDate: "" });
  const item = store.saveItem(first.id, { title: "Ichiran", categoryName: "  Ristoranti  " });
  const group = view(first).groups[0];
  store.saveGroupNotes(first.id, group.id, "Prenotare prima.");
  assert.equal(store.saveItem(first.id, { title: "Sushi", categoryName: "ristoranti" }).groupId, item.groupId);
  assert.equal(view(second).groups.length, 0);
  store.saveItem(second.id, { title: "Bistrot", categoryId: group.categoryId });
  assert.notEqual(view(second).groups[0].id, group.id);
  assert.equal(view(second).groups[0].notes, "");
  assert.equal(view(first).items.length, 2);
  assert.throws(() => store.saveGroupNotes(second.id, group.id, "No"), /disponibile/);
  const raw = localStorage.getItem(store.STORAGE_KEY);
  const menu = categoryChoices(view(first), "  RISTORANTI ");
  assert.match(menu, /Ristoranti/);
  assert.doesNotMatch(menu, /Usa o crea/);
  assert.throws(() => store.saveItem(first.id, { title: "", categoryName: "CIAO" }), /titolo/);
  assert.equal(localStorage.getItem(store.STORAGE_KEY), raw);
  store.saveCatalogCategory("Dove mangiare", group.categoryId);
  assert.equal(view(second).groups[0].name, "Dove mangiare");
  store.archiveCategory(group.categoryId);
  assert.equal(view(first).categories.length, 0);
  assert.equal(view(first).items[0].id, item.id);
  store.removeGroup(first.id, group.id);
  assert.ok(view(first).items.some(item => item.notes === "Prenotare prima." && !item.groupId));
});

test("F: appunti recenti in alto, aggiornati senza spostarli e rimossi per viaggio", () => {
  const trip = fixture();
  const first = store.saveJournal(trip.id, "Appunto precedente");
  const data = store.backupPayload().data;
  const before = "2026-01-02T09:00:00.000Z";
  store.importBackup({ ...data, journals: [{ ...first, createdAt: before }] });
  const second = store.saveJournal(trip.id, "Appunto nuovo");
  const edited = store.saveJournal(trip.id, "Precedente corretto", first.id);
  assert.equal(edited.createdAt, before);
  assert.deepEqual(recentNotes(view(trip).journals).map(note => note.id), [second.id, first.id]);
  store.removeJournal(trip.id, first.id);
  assert.deepEqual(view(trip).journals.map(note => note.text), ["Appunto nuovo"]);
});

test("G–L: round-trip transport, stay, category costs and highlights derive from the same items", () => {
  const trip = fixture();
  const transport = store.saveItem(trip.id, { title: "Roma ↔ Giappone", categoryName: "Voli", profile: "transport", pinned: true,
    date: "2027-10-12", endDate: "2027-10-13", time: "14:35", endTime: "10:15", cost: 89000, paid: 89000,
    transport: { from: "Roma", to: "Tokyo", direction: "outbound", legs: [{ direction: "return", from: "Osaka", to: "Roma", date: "2027-10-24", endDate: "2027-10-24", time: "12:30", endTime: "20:45" }] } });
  const stay = store.saveItem(trip.id, { title: "Hotel Shinjuku", profile: "stay", date: "2027-10-13", endDate: "2027-10-18",
    categoryName: "Hotel", stay: { board: "breakfast" }, cost: 48000, paid: 20000, hasCheckbox: true });
  const pinned = store.saveItem(trip.id, { title: "Parcheggio <s>", pinned: true });
  store.toggleItem(trip.id, stay.id);
  const data = view(trip);
  assert.equal(data.items.find(item => item.id === stay.id).paid, 20000);
  assert.equal(totals(data.items, trip)[0].total, 137000);
  assert.deepEqual(itinerary(trip, data).days.flatMap(day => day.events.filter(event => event.item.id === transport.id).map(event => day.date)),
    ["2027-10-12", "2027-10-13", "2027-10-24", "2027-10-24"]);
  const html = renderOverview(trip, data, "#/trip/example", "");
  for (const value of ["Osaka", "Tokyo", "Andata", "Ritorno", "5 notti", boardLabel(stay), "Parcheggio &lt;s&gt;"]) assert.ok(html.includes(value));
  assert.equal((html.match(/<strong>1370\s*€<\/strong>/g) || []).length, 1);
  assert.equal(html.split(`data-id="${transport.id}"`).length - 1, 2);
  assert.doesNotMatch(html, />890\s*€</);
  const expenses = renderExpenses(trip, data, stay.groupId);
  assert.match(expenses, /Hotel Shinjuku/);
  assert.doesNotMatch(expenses, /Roma ↔ Giappone/);
  assert.match(expenses, /1370\s*€/);
  assert.match(renderExpenses(trip, data, "missing"), /Roma ↔ Giappone/);
  store.saveItem(trip.id, { pinned: false }, pinned.id);
  assert.doesNotMatch(renderOverview(trip, view(trip), "#/trip/example", ""), /Parcheggio/);
  assert.ok(view(trip).items.some(item => item.id === pinned.id));
});

test("M–Q: legacy category associations preserve IDs and names, search and backups are isolated", () => {
  const trip = fixture();
  const group = store.saveGroup(trip.id, "Ristoranti");
  const item = store.saveItem(trip.id, { title: "Prenotazione", notes: "CODE-42", groupId: group.id });
  const raw = store.getData();
  const original = {
    schemaVersion: 3, trips: raw.trips, items: raw.items, days: [],
    groups: [{ ...group, categoryId: undefined }, { ...group, id: "other", name: " ristoranti " }],
    arbitrary: ["kept"], categories: ["unknown in v3"]
  };
  globalThis.localStorage = new Storage();
  const text = JSON.stringify(original);
  localStorage.setItem("ithaca:data:v3", text);
  const migrated = store.getData();
  assert.equal(migrated.schemaVersion, 4);
  assert.equal(localStorage.getItem("ithaca:data:v3"), text);
  assert.equal(migrated.groups.length, 2);
  assert.equal(migrated.categories.length, 1);
  assert.equal(migrated.items[0].groupId, group.id);
  assert.equal(view(trip).groups[1].name, " ristoranti ");
  assert.deepEqual(store.getData(), migrated);
  assert.deepEqual(migrated.arbitrary, ["kept"]);
  assert.deepEqual(migrated.migrationArchive.categories, ["unknown in v3"]);
  store.saveGroupNotes(trip.id, group.id, "Solo contanti");
  store.saveJournal(trip.id, "Quaderno appunti KY-42");
  for (const query of ["contanti", "KY-42"]) assert.match(notebookResults(trip, view(trip), { filter: "all", query, base: "#/trip/example" }), /Categoria|Appunto/);
  assert.equal(searchItems(view(trip).items, view(trip).groups, "code-42")[0].id, item.id);
  const backup = store.backupPayload();
  assert.deepEqual(store.decodeBackup(JSON.stringify(backup)), backup.data);
  const before = localStorage.getItem(store.STORAGE_KEY);
  localStorage.failKey = store.STORAGE_KEY;
  assert.throws(() => store.saveJournal(trip.id, "Non salvato"), /Salvataggio/);
  assert.equal(localStorage.getItem(store.STORAGE_KEY), before);
  assert.equal(overviewStatus(trip, "2027-10-13").label, "Giorno 2 di 13");
});

test("same-day transport with no times still projects departure and arrival", () => {
  const trip = fixture();
  const day = "2027-10-14";
  const item = store.saveItem(trip.id, {
    title: "Treno per Nikko", profile: "transport", date: day, endDate: day,
    transport: { from: "Asakusa", to: "Nikko" }
  });
  const date = itinerary(trip, view(trip)).days.find(value => value.date === day);
  assert.deepEqual(date.events.map(event => [event.item.id, event.label]), [
    [item.id, "Partenza · Asakusa"], [item.id, "Arrivo · Nikko"]
  ]);
});
