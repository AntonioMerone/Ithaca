import test from "node:test";
import assert from "node:assert/strict";
import { dayOffset, naturalDateRange } from "../js/calendar.js";
import { groupedTrips, renderTripsHome, updateTripCreation } from "../js/views/tripsHome.js";
import { defaultCoverColor, coverColors, PHOTO_MAX_LENGTH, validCoverPhoto } from "../js/tripCover.js";
import { backupPayload, decodeBackup, getData, importBackup, saveTrip, saveTripCover, STORAGE_KEY } from "../js/notebookStore.js";

const today = "2027-02-13";
const trip = (id, startDate = "", endDate = "") => ({ id, name: id, startDate, endDate, currency: "EUR" });

test("the collection highlights one current journey and still shows the next departure", () => {
  const trips = [
    trip("Futuro", "2027-03-16", "2027-03-22"),
    trip("Oggi", today, today), trip("In corso", "2027-02-12", "2027-02-16"),
    trip("Domani", "2027-02-14"), trip("Solo ritorno", "", "2027-01-03"),
    trip("Solo partenza", "2027-02-10"), trip("Date da decidere")
  ];
  assert.deepEqual(groupedTrips(trips, today).map(({ tone, list }) => [tone, list.map(t => t.id)]), [
    ["current", ["In corso", "Oggi"]], ["upcoming", ["Domani"]],
    ["other", ["Futuro", "Solo ritorno", "Solo partenza", "Date da decidere"]]
  ]);
  const home = renderTripsHome({ trips, items: [{ tripId: "In corso", hasCheckbox: true, checked: false, cost: 45000 }] }, today);
  assert.equal((home.match(/class="trip-card trip-card--main"/g) || []).length, 1);
  assert.match(home, /Giorno 2 di 5/);
  assert.match(home, /Si parte oggi/);
  assert.match(home, /Partenza domani/);
  assert.match(home, /Ritorno 3 gennaio 2027/);
  assert.match(home, /Cosa da fare/);
  assert.doesNotMatch(home, /450|€|Viaggi passati/);
});

test("empty, single and all-past archives keep all cards reachable", () => {
  const home = trips => renderTripsHome({ trips, items: [] }, today);
  assert.match(home([]), /C’è un mondo da vedere\.[\s\S]*Importa un backup/);
  assert.equal((home([trip("Un viaggio")]).match(/class="trip-card"/g) || []).length, 1);
  const archive = [1, 5, 3, 2, 4].map(day => trip("Viaggio " + day, "2027-01-01", "2027-01-0" + day));
  assert.deepEqual(groupedTrips(archive, today)[0].list.map(t => t.id), ["Viaggio 5", "Viaggio 4", "Viaggio 3", "Viaggio 2", "Viaggio 1"]);
  assert.match(home(archive), /Vedi tutti \(5\)[\s\S]*Viaggio 2[\s\S]*Viaggio 1/);
  assert.doesNotMatch(home(archive), /Prossima partenza|Altri viaggi/);
});

test("creation enables only valid dates and a name and calculates inclusive calendar duration", () => {
  const field = value => ({ value, validity: { badInput: false } });
  const controls = { "[data-error]": {}, "output": {}, '[type="submit"]': {} };
  const form = {
    elements: { name: field(" "), startDate: field(""), endDate: field("") },
    dataset: {}, querySelector: key => controls[key]
  };
  const draft = {};
  assert.equal(updateTripCreation(form, draft), false);
  form.elements.name.value = "Parigi";
  assert.equal(updateTripCreation(form, draft), true);
  form.elements.endDate.value = "2028-02-28";
  assert.equal(updateTripCreation(form, draft), true);
  form.elements.startDate.value = "2028-02-29";
  assert.equal(updateTripCreation(form, draft), false);
  assert.match(controls["[data-error]"].textContent, /ritorno/);
  form.elements.endDate.value = "2028-02-29";
  assert.equal(updateTripCreation(form, draft), true);
  assert.equal(controls.output.textContent, "1 giorno di viaggio");
  assert.equal(dayOffset("2028-02-28", "2028-03-01") + 1, 3);
  assert.equal(naturalDateRange("2026-12-28", "2027-01-03"), "28 dicembre 2026 – 3 gennaio 2027");
  form.dataset.saving = "true";
  assert.equal(updateTripCreation(form, draft), false);
});

test("trip cover is stable, round trips in backups and survives quota or invalid-image errors", () => {
  const storage = new Map();
  let limited = false;
  globalThis.localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem(key, value) {
      if (limited && key === STORAGE_KEY) throw new DOMException("Quota", "QuotaExceededError");
      storage.set(key, value);
    }
  };
  const entry = saveTrip({ name: "Viaggio", currency: "EUR", startDate: "", endDate: "" });
  const photo = "data:image/jpeg;base64,/9j/2Q==";
  assert.ok(Object.hasOwn(coverColors, entry.cover.color));
  assert.equal(entry.cover.color, defaultCoverColor(entry.id));
  assert.ok(validCoverPhoto(photo));
  const cover = saveTripCover(entry.id, { color: "terracotta", photo }).cover;
  const stored = storage.get(STORAGE_KEY);
  assert.throws(() => saveTripCover(entry.id, { color: "petrol", photo: "data:image/svg+xml,<svg/>" }), /non sono validi/);
  assert.throws(() => saveTripCover(entry.id, { color: "petrol", photo: photo + "A".repeat(PHOTO_MAX_LENGTH) }), /non sono validi/);
  limited = true;
  assert.throws(() => saveTripCover(entry.id, { color: "earth", photo: "" }), /spazio/);
  assert.equal(storage.get(STORAGE_KEY), stored);
  assert.deepEqual(getData().trips[0].cover, cover);
  limited = false;
  const backup = decodeBackup(JSON.stringify(backupPayload()));
  importBackup(backup);
  assert.deepEqual(getData().trips[0].cover, cover);
  assert.deepEqual(saveTripCover(entry.id, { color: "terracotta", photo: "" }).cover, { color: "terracotta" });
});
