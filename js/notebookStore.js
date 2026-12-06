import { id, validateTrip, validateItem, dayDate, MAX_DAYS } from "./notebookModel.js";
import { validDate } from "./calendar.js";
import { LEGACY_COLLECTIONS, migrateLegacy, migrateV3 } from "./migration.js";
import { categoryKey } from "./tripDetails.js";
import { coverColors, defaultCoverColor, validCoverPhoto } from "./tripCover.js";

export const STORAGE_KEY = "ithaca:data:v4";
export const BACKUP_KEY = "ithaca:data:before-import:v4";
const LEGACY_KEYS = ["ithaca:data:v3", "ithaca:data", "odysseus:data"];
const collections = ["trips", "groups", "items", "days"];
const empty = () => ({ schemaVersion: 4, trips: [], groups: [], items: [], days: [], categories: [], journals: [] });
const stamp = () => new Date().toISOString();
let cachedRaw;
let cached;

function parse(raw) {
  try { return JSON.parse(raw); } catch { throw new Error("Il file o l’archivio locale non contiene JSON valido."); }
}

function assertRecords(data, keys) {
  for (const key of keys) {
    if (!Array.isArray(data[key]) || data[key].some(record => !record || typeof record !== "object" || Array.isArray(record))) {
      throw new Error("Archivio non valido: controlla " + key + ".");
    }
  }
}

function validateV3(data) {
  assertRecords(data, collections);
  const ids = new Set();
  for (const key of collections) for (const record of data[key]) {
    if (typeof record.id !== "string" || !record.id || ids.has(record.id)) throw new Error("Identificativi mancanti o duplicati.");
    ids.add(record.id);
  }
  const groups = new Map(data.groups.map(group => [group.id, group]));
  const days = new Map(data.days.map(day => [day.id, day]));
  const dayIndexes = new Set();
  for (const trip of data.trips) if (typeof trip.name !== "string" || !/^[A-Z]{3}$/.test(trip.currency) ||
    typeof trip.startDate !== "string" || typeof trip.endDate !== "string") throw new Error("Dati del viaggio non validi.");
  for (const record of [...data.groups, ...data.days, ...data.items]) {
    if (typeof record.tripId !== "string") throw new Error("Riferimento al viaggio non valido.");
  }
  for (const group of data.groups) if (typeof group.name !== "string" || !Number.isFinite(group.order)) throw new Error("Gruppo non valido.");
  for (const day of data.days) {
    const key = JSON.stringify([day.tripId, day.index]);
    if (!Number.isInteger(day.index) || day.index < 0 || day.index >= MAX_DAYS || dayIndexes.has(key) || typeof day.place !== "string") throw new Error("Giornata non valida o duplicata.");
    dayIndexes.add(key);
  }
  for (const item of data.items) {
    if (typeof item.title !== "string" || typeof item.notes !== "string" || !Number.isFinite(item.order) ||
      typeof item.hasCheckbox !== "boolean" || typeof item.checked !== "boolean" ||
      [item.date, item.endDate, item.time, item.endTime].some(value => typeof value !== "string") ||
      item.legacy?.stops != null && !Array.isArray(item.legacy.stops) ||
      [item.cost, item.paid].some(value => value !== null && (!Number.isSafeInteger(value) || value < 0 || value > 999_999_999_999)) ||
      item.paid !== null && (item.cost === null || item.paid > item.cost)) throw new Error("Voce o importo non valido.");
    if (item.currency != null && !/^[A-Z]{3}$/.test(item.currency)) throw new Error("Valuta della voce non valida.");
    if (item.groupId && groups.get(item.groupId) && groups.get(item.groupId).tripId !== item.tripId ||
      item.dayId && days.get(item.dayId) && days.get(item.dayId).tripId !== item.tripId) throw new Error("Una voce fa riferimento a un altro viaggio.");
  }
  return data;
}

function validateV4(data) {
  validateV3(data);
  assertRecords(data, ["categories", "journals"]);
  const ids = new Set(collections.flatMap(key => data[key].map(record => record.id)));
  const names = new Set();
  const catalogIds = new Set();
  const validId = record => {
    if (typeof record.id !== "string" || !record.id || ids.has(record.id)) throw new Error("Identificativo mancante o duplicato.");
    ids.add(record.id);
  };
  for (const category of data.categories) {
    validId(category);
    const key = categoryKey(category.name);
    if (typeof category.name !== "string" || !key || !category.archived && names.has(key)) throw new Error("Categoria non valida o duplicata.");
    if (!category.archived) names.add(key);
    catalogIds.add(category.id);
  }
  for (const group of data.groups) {
    if (!catalogIds.has(group.categoryId) || typeof group.notes !== "string") throw new Error("Associazione di categoria non valida.");
  }
  for (const note of data.journals) {
    validId(note);
    if (typeof note.tripId !== "string" || typeof note.text !== "string" ||
      typeof note.createdAt !== "string" || !Number.isFinite(Date.parse(note.createdAt))) throw new Error("Appunto non valido.");
  }
  for (const item of data.items) {
    if (item.profile !== undefined && !["normal", "transport", "stay"].includes(item.profile)) throw new Error("Profilo non valido.");
    if (item.transport?.legs !== undefined && (!Array.isArray(item.transport.legs) ||
      item.transport.legs.some(leg => !leg || typeof leg !== "object" || Array.isArray(leg)))) throw new Error("Tratte non valide.");
  }
  return data;
}

function save(data) {
  const raw = JSON.stringify(data);
  try { localStorage.setItem(STORAGE_KEY, raw); }
  catch { throw new Error("Salvataggio non riuscito. Verifica lo spazio disponibile nel browser."); }
  cachedRaw = raw;
  cached = data;
  return data;
}

export function getData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw !== null) {
    if (raw === cachedRaw) return cached;
    const data = decodeData(parse(raw));
    cached = data;
    cachedRaw = raw;
    return data;
  }
  const previous = LEGACY_KEYS.map(key => localStorage.getItem(key)).find(value => value !== null);
  // The legacy key is left intact even if quota prevents committing v4.
  return save(previous !== undefined ? decodeData(parse(previous)) : empty());
}

function decodeData(data, version) {
  if (!data || !Array.isArray(data.trips)) throw new Error("Archivio non valido: manca l’elenco dei viaggi.");
  const schema = Number(data.schemaVersion || version || 1);
  if (![1, 2, 3, 4].includes(schema) || version && ![1, 2, 3, 4].includes(Number(version))) throw new Error("Versione del backup non supportata.");
  if (schema === 4) return validateV4(data);
  if (schema === 3) return validateV4(migrateV3(validateV3(data)));
  assertRecords(data, ["trips", ...Object.keys(LEGACY_COLLECTIONS).filter(key => key in data)]);
  return validateV4(migrateV3(validateV3(migrateLegacy(data))));
}

export function decodeBackup(raw) {
  const backup = typeof raw === "string" ? parse(raw) : raw;
  if (!backup?.data) throw new Error("Backup non valido.");
  return decodeData(backup.data, backup.version);
}

export function backupPayload(data = getData()) {
  return { app: "Ithaca", version: 4, exportedAt: stamp(), data };
}

export function importBackup(data) {
  validateV4(data);
  const current = localStorage.getItem(STORAGE_KEY);
  if (current !== null) {
    try { localStorage.setItem(BACKUP_KEY, current); }
    catch { throw new Error("Spazio insufficiente per conservare una copia dell’archivio. Il ripristino non è stato eseguito."); }
  }
  return save(data);
}

function change(fn) {
  const data = structuredClone(getData());
  const result = fn(data);
  save(data);
  return result;
}

function find(data, key, recordId, tripId) {
  const record = data[key].find(value => value.id === recordId && (tripId === undefined || value.tripId === tripId));
  if (!record) throw new Error("Questo elemento non è più disponibile.");
  return record;
}

function validateDayRanges(data, trip, day) {
  const date = dayDate(trip, day);
  if (date && data.items.some(item => item.tripId === trip.id && item.dayId === day.id && validDate(item.endDate) && item.endDate < date)) {
    throw new Error("Una voce di questa giornata finirebbe prima di iniziare. Aggiorna prima la data di fine della voce.");
  }
}

export function saveTrip(fields, tripId) {
  return change(data => {
    const previous = tripId ? find(data, "trips", tripId) : null;
    const trip = { ...(previous || { id: id(), createdAt: stamp() }), ...fields, updatedAt: stamp() };
    if (!previous) trip.cover ??= { color: defaultCoverColor(trip.id) };
    validateTrip(trip);
    if (previous && trip.startDate !== previous.startDate) {
      for (const day of data.days.filter(day => day.tripId === trip.id)) validateDayRanges(data, trip, day);
    }
    if (previous && trip.currency !== previous.currency) {
      for (const item of data.items.filter(item => item.tripId === trip.id && item.cost !== null)) item.currency ||= previous.currency;
    }
    if (previous) Object.assign(previous, trip);
    else data.trips.push(trip);
    return trip;
  });
}

export function saveTripCover(tripId, { color, photo }) {
  if (!Object.hasOwn(coverColors, color) || (photo && !validCoverPhoto(photo))) {
    throw new Error("Il colore o la foto selezionata non sono validi.");
  }
  return change(data => {
    const trip = find(data, "trips", tripId);
    trip.cover = { color, ...(photo ? { photo } : {}) };
    trip.updatedAt = stamp();
    return trip;
  });
}

export function removeTrip(tripId) {
  return change(data => {
    find(data, "trips", tripId);
    data.trips = data.trips.filter(trip => trip.id !== tripId);
    for (const key of ["items", "days", "groups", "journals"]) data[key] = data[key].filter(record => record.tripId !== tripId);
  });
}

export function saveItem(tripId, fields, itemId) {
  return change(data => {
    const trip = find(data, "trips", tripId);
    const previous = itemId ? find(data, "items", itemId, tripId) : null;
    const { categoryId, categoryName, ...values } = fields;
    const item = {
      ...(previous || { id: id(), tripId, createdAt: stamp(), order: Date.now(), title: "", groupId: null,
        dayId: null, date: "", time: "", endDate: "", endTime: "", notes: "", hasCheckbox: false,
        checked: false, itinerary: false, cost: null, paid: null }), ...values, updatedAt: stamp()
    };
    if (categoryId || categoryKey(categoryName)) {
      const category = categoryId ? activeCategory(data, categoryId) : ensureCategory(data, categoryName);
      item.groupId = attachCategory(data, tripId, category).id;
    }
    // Keep an imported issue editable and accessible even if its old group/day is missing.
    for (const [field, key] of [["groupId", "groups"], ["dayId", "days"]]) {
      if (item[field] && item[field] === previous?.[field] && !data[key].some(value => value.id === item[field] && value.tripId === tripId)) item[field] = null;
    }
    validateItem(item, trip, data);
    if (previous) Object.assign(previous, item);
    else data.items.push(item);
    return item;
  });
}

export function toggleItem(tripId, itemId) {
  return change(data => {
    const item = find(data, "items", itemId, tripId);
    if (!item.hasCheckbox) throw new Error("Questa voce non ha una checkbox.");
    item.checked = !item.checked;
    item.updatedAt = stamp();
  });
}

export function removeItem(tripId, itemId) {
  return change(data => {
    find(data, "items", itemId, tripId);
    data.items = data.items.filter(item => item.id !== itemId);
  });
}

export function saveGroup(tripId, name, groupId) {
  if (!categoryKey(name)) throw new Error("Scrivi il nome della categoria.");
  return change(data => {
    find(data, "trips", tripId);
    if (!groupId) return attachCategory(data, tripId, ensureCategory(data, name));
    const group = find(data, "groups", groupId, tripId);
    renameCategory(data, group.categoryId, name);
    return { ...group, name: name.trim() };
  });
}

function activeCategory(data, categoryId) {
  const category = find(data, "categories", categoryId);
  if (category.archived) throw new Error("La categoria è stata rimossa dal catalogo.");
  return category;
}

function ensureCategory(data, name) {
  const key = categoryKey(name);
  const existing = data.categories.find(category => !category.archived && categoryKey(category.name) === key);
  if (existing) return existing;
  if (!key) throw new Error("Scrivi il nome della categoria.");
  const category = { id: id(), name: name.trim(), createdAt: stamp() };
  data.categories.push(category);
  return category;
}

function renameCategory(data, categoryId, name) {
  const key = categoryKey(name);
  if (!key) throw new Error("Scrivi il nome della categoria.");
  const category = find(data, "categories", categoryId);
  if (data.categories.some(other => other.id !== category.id && !other.archived && categoryKey(other.name) === key)) {
    throw new Error("Esiste già una categoria con questo nome.");
  }
  Object.assign(category, { name: name.trim(), updatedAt: stamp() });
  for (const group of data.groups) if (group.categoryId === category.id) group.labelOverride = "";
}

function attachCategory(data, tripId, category) {
  const groups = data.groups.filter(group => group.tripId === tripId);
  const existing = groups.find(group => group.categoryId === category.id);
  if (existing) return existing;
  const group = {
    id: id(), categoryId: category.id, tripId, name: category.name, notes: "",
    order: Math.max(-1, ...groups.map(group => group.order)) + 1, createdAt: stamp()
  };
  data.groups.push(group);
  return group;
}

export function saveCatalogCategory(name, categoryId) {
  return change(data => categoryId ? renameCategory(data, categoryId, name) : ensureCategory(data, name));
}

export function archiveCategory(categoryId) {
  return change(data => Object.assign(activeCategory(data, categoryId), { archived: true, updatedAt: stamp() }));
}

export function saveGroupNotes(tripId, groupId, notes) {
  return change(data => Object.assign(find(data, "groups", groupId, tripId), { notes, updatedAt: stamp() }));
}

export function saveJournal(tripId, text, noteId) {
  const clean = text.trim();
  if (!clean) throw new Error("Scrivi un appunto.");
  return change(data => {
    find(data, "trips", tripId);
    const note = noteId ? find(data, "journals", noteId, tripId) : { id: id(), tripId, createdAt: stamp() };
    Object.assign(note, { text: clean, updatedAt: stamp() });
    if (!noteId) data.journals.push(note);
    return note;
  });
}

export function removeJournal(tripId, noteId) {
  return change(data => {
    const note = find(data, "journals", noteId, tripId);
    data.journals = data.journals.filter(value => value !== note);
  });
}

export function removeGroup(tripId, groupId) {
  return change(data => {
    const group = find(data, "groups", groupId, tripId);
    if (group.notes.trim()) data.items.push({
      id: id(), tripId, groupId: null, dayId: null, title: "Note · " + (find(data, "categories", group.categoryId).name),
      notes: group.notes, date: "", endDate: "", time: "", endTime: "", hasCheckbox: false,
      checked: false, cost: null, paid: null, itinerary: false, order: Date.now(), createdAt: stamp(), updatedAt: stamp()
    });
    data.groups = data.groups.filter(group => group.id !== groupId);
    for (const item of data.items.filter(item => item.tripId === tripId && item.groupId === groupId)) {
      item.groupId = null;
      item.updatedAt = stamp();
    }
  });
}

export function moveGroup(tripId, groupId, offset) {
  return change(data => {
    const groups = data.groups.filter(group => group.tripId === tripId).sort((a, b) => a.order - b.order);
    const index = groups.findIndex(group => group.id === groupId);
    if (index < 0 || !groups[index + offset]) return;
    [groups[index], groups[index + offset]] = [groups[index + offset], groups[index]];
    groups.forEach((group, order) => { group.order = order; group.updatedAt = stamp(); });
  });
}

export function saveDay(tripId, index, place) {
  if (!Number.isInteger(index) || index < 0 || index >= MAX_DAYS) throw new Error("Numero di giornata non valido.");
  return change(data => {
    find(data, "trips", tripId);
    let day = data.days.find(day => day.tripId === tripId && day.index === index);
    if (!day) {
      day = { id: id(), tripId, index, createdAt: stamp() };
      data.days.push(day);
    }
    Object.assign(day, { place: place.trim(), updatedAt: stamp() });
    return day;
  });
}

export function moveDay(tripId, dayId, offset) {
  return change(data => {
    const trip = find(data, "trips", tripId);
    const day = find(data, "days", dayId, tripId);
    const next = day.index + offset;
    if (!Number.isInteger(next) || next < 0 || next >= MAX_DAYS) throw new Error("Questa giornata non può essere spostata qui.");
    const other = data.days.find(value => value.tripId === tripId && value.index === next);
    if (other) {
      other.index = day.index;
      other.updatedAt = stamp();
      validateDayRanges(data, trip, other);
    }
    day.index = next;
    day.updatedAt = stamp();
    validateDayRanges(data, trip, day);
  });
}

