import { validDate, validTime, validateDates, addDays, dayOffset, todayKey } from "./calendar.js";
import { validateProfile } from "./tripDetails.js";

export const MAX_DAYS = 366;
export const id = () => crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16)).join("-");
export const escape = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const fold = value => String(value).normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("it");

export function money(value) {
  if (value == null || String(value).trim() === "") return null;
  const normalized = String(value).trim().replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) throw new Error("Usa un importo positivo con al massimo due decimali, oppure zero.");
  const [whole, fraction = ""] = normalized.split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents) || cents > 999_999_999_999) throw new Error("L’importo è troppo grande.");
  return cents;
}

export function currencyCode(value) {
  return /^[A-Z]{3}$/.test(value || "") ? value : "EUR";
}

const formatters = new Map();
export function formatMoney(cents, currency) {
  const code = currencyCode(currency);
  if (!formatters.has(code)) formatters.set(code, new Intl.NumberFormat("it-IT", { style: "currency", currency: code, maximumFractionDigits: 2, minimumFractionDigits: 0 }));
  return formatters.get(code).format(cents / 100);
}

export function validateTrip(trip) {
  if (!trip.name.trim()) throw new Error("Scrivi il nome del viaggio.");
  if (trip.endDate && !trip.startDate) {
    if (!validDate(trip.endDate)) throw new Error("Inserisci una data di fine valida.");
  } else validateDates(trip.startDate, trip.endDate);
  if (!/^[A-Z]{3}$/.test(trip.currency)) throw new Error("Scegli una valuta di tre lettere, ad esempio EUR.");
}

export function dayDate(trip, day) {
  return day ? addDays(trip.startDate, day.index) : "";
}

export function validateItem(item, trip, data) {
  if (!item.title.trim()) throw new Error("Scrivi un titolo per la voce.");
  if (item.groupId && !data.groups.some(group => group.id === item.groupId && group.tripId === trip.id)) throw new Error("Questo gruppo non è disponibile.");
  const day = data.days.find(day => day.id === item.dayId && day.tripId === trip.id);
  if (item.dayId && !day) throw new Error("Questa giornata non è disponibile.");
  if (item.dayId && item.date) throw new Error("Scegli una data o una giornata.");
  const date = dayDate(trip, day) || item.date;
  if (item.profile === "transport") validateProfile(item, date);
  else validateDates(date, item.endDate);
  if ((item.time && !validTime(item.time)) || (item.endTime && !validTime(item.endTime))) throw new Error("Inserisci un orario valido.");
  if (date && item.endDate === date && item.time && item.endTime && item.endTime < item.time) {
    throw new Error("L’ora di fine non può precedere l’inizio nella stessa giornata.");
  }
  for (const amount of [item.cost, item.paid]) {
    if (amount !== null && (!Number.isSafeInteger(amount) || amount < 0 || amount > 999_999_999_999)) throw new Error("Importo non valido.");
  }
  if (item.paid !== null && (item.cost === null || item.paid > item.cost)) throw new Error("L’importo pagato non può superare il costo.");
}

export function completion(items) {
  const tasks = items.filter(item => item.hasCheckbox);
  return { total: tasks.length, done: tasks.filter(item => item.checked).length };
}

export function filterItems(items, filter) {
  if (filter === "todo") return items.filter(item => item.hasCheckbox && !item.checked);
  if (filter === "done") return items.filter(item => item.hasCheckbox && item.checked);
  return items;
}

export function notebookMatches(items, groups, { filter, query }) {
  return query.trim() ? searchItems(items, groups, query) : filterItems(items, filter);
}

export function tripData(data, tripId) {
  const result = Object.fromEntries(["groups", "items", "days", "journals"].map(key => [key, (data[key] || []).filter(record => record.tripId === tripId)]));
  const catalog = new Map((data.categories || []).map(category => [category.id, category]));
  result.groups = result.groups.map(group => ({ ...group, name: group.labelOverride || catalog.get(group.categoryId)?.name || group.name }));
  result.categories = (data.categories || []).filter(category => !category.archived);
  return result;
}

export function searchItems(items, groups, query) {
  const names = new Map(groups.map(group => [group.id, group.name]));
  const words = fold(query).trim().split(/\s+/).filter(Boolean);
  return words.length ? items.filter(item => {
    const text = fold([item.title, item.notes, names.get(item.groupId), JSON.stringify(item.transport || item.stay || ""), item.legacy ? JSON.stringify(item.legacy.values) : ""].join(" "));
    return words.every(word => text.includes(word));
  }) : items;
}

export function searchText(value, query) {
  const text = fold(value);
  return fold(query).trim().split(/\s+/).every(word => text.includes(word));
}

export function expenseItems(items) {
  return items.filter(item => item.cost !== null);
}

export function hasBalance(item) {
  return item.cost !== null && item.paid !== null && item.paid < item.cost;
}

export function totals(items, trip) {
  const currencies = new Map();
  for (const item of expenseItems(items)) {
    const currency = item.currency || trip.currency;
    if (!currencies.has(currency)) currencies.set(currency, { total: 0, paid: 0, due: 0, unknown: 0 });
    const total = currencies.get(currency);
    total.total += item.cost;
    if (item.paid === null) total.unknown += item.cost;
    else {
      total.paid += item.paid;
      total.due += item.cost - item.paid;
    }
  }
  return [...currencies].map(([currency, value]) => ({ currency, ...value }));
}

export function itinerary(trip, { items, days }) {
  const byIndex = new Map(days.map(day => [day.index, day]));
  const byId = new Map(days.map(day => [day.id, day]));
  const calendar = new Map();
  const undated = [];
  const ideas = [];
  const start = validDate(trip.startDate) ? trip.startDate : "";
  const end = validDate(trip.endDate) ? trip.endDate : "";
  const length = start && end && end >= start ? dayOffset(start, end) + 1 : start ? 1 : 0;
  const endWindow = Math.min(length, MAX_DAYS);

  function getDate(date) {
    const index = start ? dayOffset(start, date) : null;
    if (!calendar.has(date)) calendar.set(date, {
      date, index: index >= 0 && start ? index : null, day: byIndex.get(index),
      outside: Boolean((start && date < start) || (end && date > end)), events: []
    });
    return calendar.get(date);
  }
  for (let index = 0; index < endWindow; index++) getDate(addDays(start, index));
  const draftEvents = new Map();
  for (const day of days) {
    const date = dayDate(trip, day);
    if (date) getDate(date);
    else {
      const entry = { index: day.index, day, date: "", events: [] };
      undated.push(entry);
      draftEvents.set(day.id, entry);
    }
  }

  for (const item of items) {
    const date = dayDate(trip, byId.get(item.dayId)) || (validDate(item.date) ? item.date : "");
    const draft = draftEvents.get(item.dayId);
    const transport = item.profile === "transport";
    const stay = item.profile === "stay";
    const sameDayFinish = item.endDate === date && (transport || stay ||
      validTime(item.endTime) && (!validTime(item.time) || item.endTime > item.time));
    const finish = validDate(item.endDate) && (!date || item.endDate > date || sameDayFinish) ? item.endDate : "";
    const destinationDate = transport && !finish && date && !item.endDate &&
      validTime(item.endTime) && (item.transport?.to || item.time !== item.endTime) ? date : finish;
    const hasArrival = item.legacy?.stops?.some(event => event?.date === destinationDate &&
      event.time === item.endTime && (!transport || event.label === "Arrivo"));
    const departureLabel = transport ? ["Partenza", item.transport?.from].filter(Boolean).join(" · ") : stay ? "Check-in" : finish ? "Inizio" : "";
    const arrivalLabel = transport ? ["Arrivo", item.transport?.to].filter(Boolean).join(" · ") : stay ? "Check-out" : date ? "Fine" : "";
    if (date) getDate(date).events.push({ item, time: validTime(item.time) ? item.time : "", label: departureLabel });
    else if (draft) draft.events.push({ item, time: item.time, label: "" });
    else if (!finish && item.itinerary) ideas.push(item);
    if (destinationDate && !hasArrival) getDate(destinationDate).events.push({ item, time: validTime(item.endTime) ? item.endTime : "", label: arrivalLabel });
    if (transport) for (const leg of item.transport?.legs || []) {
      if (validDate(leg.date)) getDate(leg.date).events.push({ item, time: leg.time || "", label: "Partenza" + (leg.from ? " · " + leg.from : "") });
      const arrival = leg.endDate || (leg.endTime ? leg.date : "");
      if (validDate(arrival)) getDate(arrival).events.push({ item, time: leg.endTime || "", label: "Arrivo" + (leg.to ? " · " + leg.to : "") });
    }
    for (const event of item.legacy?.stops || []) {
      if (validDate(event?.date)) getDate(event.date).events.push({ item, time: validTime(event.time) ? event.time : "", label: event.label });
    }
  }
  const result = [...calendar.values()].sort((a, b) => a.date.localeCompare(b.date))
    .concat(undated.sort((a, b) => a.index - b.index));
  for (const day of result) day.events.sort((a, b) => (a.time || "~").localeCompare(b.time || "~") || a.item.order - b.item.order);
  return { days: result, ideas, truncated: length > endWindow };
}

export function tripPeriod(trip, today = todayKey()) {
  if (validDate(trip.endDate) && trip.endDate < today) return "Passati";
  if (!validDate(trip.startDate)) return "Senza date";
  if (trip.startDate > today) return "Prossimi";
  return "In corso";
}

export const periods = ["In corso", "Prossimi", "Passati", "Senza date"];
