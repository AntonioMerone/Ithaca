import { validDate, validTime, validateDates, dayOffset, todayKey } from "./calendar.js";

export const categoryKey = name => String(name || "").trim().replace(/\s+/g, " ").toLocaleLowerCase("it");
export const BOARDS = {
  room: "Solo pernottamento", breakfast: "Colazione inclusa", half: "Mezza pensione",
  full: "Pensione completa", all: "All inclusive", other: "Altro"
};
export const DIRECTIONS = { outbound: "Andata", return: "Ritorno", connection: "Scalo" };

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
  if (end && today > end) return { length, label: "Viaggio terminato" };
  if (!start) return { length, label: "" };
  const offset = dayOffset(start, today);
  if (offset < 0) return { length, label: offset === -1 ? "Partenza domani" : "Partenza tra " + -offset + " giorni" };
  return { length, label: !offset ? "Partenza oggi" : "Giorno " + (offset + 1) };
}

export function recentNotes(notes) {
  return [...notes].reverse().sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
