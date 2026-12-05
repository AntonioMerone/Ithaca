import { validDate, validTime } from "./calendar.js";
import { currencyCode, id, money } from "./notebookModel.js";
import { categoryKey, BOARDS } from "./tripDetails.js";

export function migrateV3(data) {
  const { categories: previousCategories, journals: previousJournals, ...original } = data;
  const categories = [];
  const byName = new Map();
  const groups = data.groups.map(group => {
    const name = group.name.trim() || "Senza nome";
    const key = categoryKey(name);
    if (!byName.has(key)) {
      const category = { id: id(), name };
      byName.set(key, category);
      categories.push(category);
    }
    const category = byName.get(key);
    return { ...group, categoryId: category.id, labelOverride: group.name === category.name ? "" : group.name, notes: typeof group.notes === "string" ? group.notes : "" };
  });
  const items = data.items.map(item => {
    const legacy = item.legacy?.values || {};
    const next = { ...item };
    if (legacy.pinned === true && next.pinned === undefined) next.pinned = true;
    if (next.profile !== undefined) return next;
    if (item.legacy?.source === "flights" || item.legacy?.source === "activities" && legacy.type === "trasporto") {
      const direction = { andata: "outbound", ritorno: "return", scalo: "connection" }[String(legacy.type).toLowerCase()];
      return {
        ...next, profile: "transport",
        transport: { from: string(legacy.from), to: string(legacy.to), direction: direction || "", legs: [] }
      };
    }
    if (item.legacy?.source === "stays") {
      const treatment = string(legacy.mealsNotes).trim();
      const board = Object.keys(BOARDS).find(key => categoryKey(BOARDS[key]) === categoryKey(treatment));
      return { ...next, profile: "stay", stay: { board: board || (treatment ? "other" : ""), description: board ? "" : treatment } };
    }
    return next;
  });
  const migrated = { ...original, schemaVersion: 4, groups, items, categories, journals: [] };
  if (previousCategories !== undefined || previousJournals !== undefined) {
    migrated.migrationArchive = {};
    if (data.migrationArchive !== undefined) migrated.migrationArchive.previous = data.migrationArchive;
    if (previousCategories !== undefined) migrated.migrationArchive.categories = previousCategories;
    if (previousJournals !== undefined) migrated.migrationArchive.journals = previousJournals;
  }
  return migrated;
}

export const LEGACY_COLLECTIONS = {
  flights: "Voli", stays: "Soggiorni", activities: "Attività", expenses: "Spese",
  checklistItems: "Checklist", notes: "Note", timelineItems: "Itinerario"
};
const labels = {
  airline: "Compagnia", flightNumber: "Numero volo", bookingNumber: "Prenotazione",
  baggage: "Bagaglio", address: "Indirizzo", phone: "Telefono", link: "Link",
  mealsNotes: "Pasti", location: "Luogo", destination: "Destinazione", dueDate: "Scadenza",
  category: "Categoria", hotel: "Soggiorno", hotelCheckIn: "Check-in", hotelCheckOut: "Check-out",
  budgetEstimate: "Stima", arrivalDate: "Arrivo", departureDate: "Partenza", arrivalTime: "Ora di arrivo",
  checkOutTime: "Ora di check-out"
};
const string = value => String(value ?? "");

export function legacyNotes(values) {
  return Object.entries(labels).filter(([key]) => values[key] != null && values[key] !== "")
    .map(([key, label]) => label + ": " + values[key]).join("\n");
}

function amount(value) {
  try { return money(value); } catch { return null; }
}

function project(source, values, trip, linked) {
  const rawCost = values[source === "expenses" ? "amount" : "cost"];
  const duplicate = source === "expenses" && linked;
  const excluded = source === "timelineItems" && values.includeInBudget !== true;
  let cost = duplicate || excluded ? null : amount(rawCost);
  if (cost === 0 && source !== "expenses") cost = null;
  const state = values[source === "expenses" ? "status" : "paymentStatus"];
  const explicit = state === "paid" ? cost : state === "unpaid" ? 0 : state === "partial" ? amount(values.paidAmount) : null;
  const paid = cost === null || explicit > cost ? null : explicit;
  const start = ({ flights: values.departureDate, stays: values.checkInDate })[source] ?? (source !== "checklistItems" ? values.date : "");
  const end = ({ flights: values.arrivalDate, stays: values.checkOutDate })[source] || "";
  const time = ({ flights: values.departureTime, stays: values.checkInTime })[source] || values.time;
  const endTime = source === "flights" ? values.arrivalTime : values.checkOutTime;
  const route = [values.from, values.to].filter(Boolean).join(" → ");
  const stop = values.stopover || {};
  const stopDate = stop.date || values.stopoverDate;
  const stops = [];
  if (source === "flights" && validDate(stopDate)) stops.push({ date: stopDate, time: stop.time || values.stopoverTime, label: "Scalo" });
  if (source === "flights" && start === end && validDate(end) && validTime(endTime)) stops.push({ date: end, time: endTime, label: "Arrivo" });
  if ((source === "flights" || source === "stays") && validDate(end) && (!validDate(start) || end < start)) {
    stops.push({ date: end, time: endTime, label: source === "flights" ? "Arrivo" : "Check-out" });
  }
  const note = [values.content, values.notes, legacyNotes(values)].filter(Boolean);
  if (rawCost && (excluded || duplicate)) note.push("Importo storico: " + rawCost + " · escluso dai totali precedenti.");
  if (values.pinned === true) note.push("Contrassegnata in evidenza nella versione precedente.");
  return {
    title: string(values.title || values.name || values.structureName || route || values.flightNumber || LEGACY_COLLECTIONS[source]),
    notes: note.join("\n\n"),
    hasCheckbox: source === "checklistItems" || values.hasCheckbox === true,
    checked: source === "checklistItems" ? values.completed === true : values.hasCheckbox === true && values.checked === true,
    date: validDate(start) ? start : "",
    endDate: validDate(start) && validDate(end) && end >= start ? end : "",
    time: validTime(time) ? time : "",
    endTime: validTime(endTime) ? endTime : "",
    itinerary: source === "timelineItems",
    cost, paid, currency: currencyCode(string(values.currency || trip?.currency).toUpperCase()),
    legacy: { source, values, stops }
  };
}

export function migrateLegacy(raw) {
  const used = new Set();
  function unique(value) {
    const candidate = string(value);
    const result = candidate && !used.has(candidate) ? candidate : id();
    used.add(result);
    return result;
  }
  const trips = raw.trips.filter(value => value && typeof value === "object").map(value => ({
    ...value, id: unique(value.id), name: string(value.name || "Viaggio senza nome"),
    startDate: string(value.startDate), endDate: string(value.endDate),
    currency: currencyCode(string(value.currency).toUpperCase())
  }));
  const groups = [];
  const items = [];
  const tripMap = new Map(trips.map(trip => [trip.id, trip]));
  const linked = new Set(["flights", "stays", "activities"].flatMap(source =>
    (Array.isArray(raw[source]) ? raw[source] : []).filter(Boolean).map(value => JSON.stringify([string(value.tripId), source, string(value.id)]))
  ));
  for (const [source, label] of Object.entries(LEGACY_COLLECTIONS)) {
    const byTrip = new Map();
    for (const value of Array.isArray(raw[source]) ? raw[source] : []) {
      if (!value || typeof value !== "object") continue;
      const tripId = string(value.tripId);
      if (tripMap.has(tripId) && !byTrip.has(tripId)) {
        const group = { id: unique(), tripId, name: label, order: groups.length };
        byTrip.set(tripId, group);
        groups.push(group);
      }
      const duplicate = linked.has(JSON.stringify([tripId, value.sourceType, string(value.sourceId)]));
      items.push({
        id: unique(value.id), tripId, groupId: byTrip.get(tripId)?.id || null, dayId: null,
        order: items.length, createdAt: value.createdAt || "", updatedAt: value.updatedAt || "",
        ...project(source, value, tripMap.get(tripId), duplicate)
      });
    }
  }
  for (const trip of trips) {
    const destinations = Array.isArray(trip.destinations) ? trip.destinations : string(trip.destinations).split(",").filter(Boolean);
    const notes = [];
    if (trip.notes) notes.push({ title: "Note del viaggio", notes: trip.notes });
    if (Number(trip.budgetTotal) > 0) notes.push({ title: "Budget della versione precedente", notes: trip.budgetTotal + " " + trip.currency });
    for (const destination of destinations) {
      const value = typeof destination === "string" ? { name: destination } : destination;
      if (!value) continue;
      notes.push({
        title: value.name || "Destinazione",
        notes: [value.notes, legacyNotes(value)].filter(Boolean).join("\n"),
        legacy: { source: "destination", values: value }
      });
    }
    if (!notes.length) continue;
    const group = { id: unique(), tripId: trip.id, name: "Informazioni del viaggio", order: groups.length };
    groups.push(group);
    for (const note of notes) items.push({
      id: unique(), tripId: trip.id, groupId: group.id, dayId: null, order: items.length,
      hasCheckbox: false, checked: false, date: "", endDate: "", time: "", endTime: "",
      itinerary: false, cost: null, paid: null, createdAt: "", updatedAt: "", ...note
    });
  }
  const known = new Set(["trips", "schemaVersion", ...Object.keys(LEGACY_COLLECTIONS)]);
  const legacyExtras = Object.fromEntries(Object.entries(raw).filter(([key]) => !known.has(key)));
  return { schemaVersion: 3, trips, groups, items, days: [], legacyExtras };
}
