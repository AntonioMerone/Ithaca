import { validDate, validTime, validateDates, dayOffset, todayKey } from "./calendar.js";

export const categoryKey = name => String(name || "").trim().replace(/\s+/g, " ").toLocaleLowerCase("it");
export const BOARDS = {
  room: "Solo pernottamento", breakfast: "Colazione inclusa", half: "Mezza pensione",
  full: "Pensione completa", all: "All inclusive", other: "Altro"
};
export const DIRECTIONS = { outbound: "Andata", intermediate: "Volo intermedio", return: "Ritorno", connection: "Scalo" };

export function primaryLeg(item) {
  return { ...item.transport, date: item.date, time: item.time, endDate: item.endDate, endTime: item.endTime };
}

export function transportLegs(item) {
  return [primaryLeg(item), ...(item.transport?.legs || [])];
}

export function boardLabel(item) {
  const { board, description } = item.stay || {};
  return board === "other" ? description || BOARDS.other : BOARDS[board] || "";
}

export function validateProfile(item, effectiveDate) {
  if (item.profile !== "transport") return;
  for (const leg of [{ ...primaryLeg(item), date: effectiveDate }, ...(item.transport?.legs || [])]) {
    if (leg.date || !leg.endDate) validateDates(leg.date, leg.endDate);
    else if (!validDate(leg.endDate)) throw new Error("Inserisci una data di arrivo valida.");
    if ((leg.time && !validTime(leg.time)) || (leg.endTime && !validTime(leg.endTime))) throw new Error("Inserisci un orario valido.");
    if (leg.date && (!leg.endDate || leg.date === leg.endDate) && leg.time && leg.endTime && leg.time > leg.endTime) {
      throw new Error("Per un arrivo dopo mezzanotte indica la data di arrivo.");
    }
  }
}

export function overviewStatus(trip, today = todayKey()) {
  const start = validDate(trip.startDate) ? trip.startDate : "";
  const end = validDate(trip.endDate) ? trip.endDate : "";
  const length = start && end >= start ? dayOffset(start, end) + 1 : null;
  if (end && today > end) return { length, label: "Viaggio concluso" };
  if (!start) return { length, label: end ? "Partenza da definire" : "Date da definire" };
  const offset = dayOffset(start, today);
  if (offset < 0) return { length, label: offset === -1 ? "Partenza domani" : "Tra " + -offset + " giorni" };
  if (offset === 0) return { length, label: "Si parte oggi" };
  if (length && today === end) return { length, label: "Ultimo giorno di viaggio" };
  return { length, label: "Giorno " + (offset + 1) + (length ? " di " + length : "") };
}

export const durationLabel = length => length ? length + (length === 1 ? " giorno" : " giorni") + " di viaggio" : "";

export function recentNotes(notes) {
  return [...notes].reverse().sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
