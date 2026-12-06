const DAY = 86_400_000;
const labels = new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const short = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", timeZone: "UTC" });
const long = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value;
}

export function validTime(value) {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function addDays(date, offset) {
  if (!validDate(date)) return "";
  const result = new Date(Date.parse(date) + offset * DAY).toISOString().split("T")[0];
  return validDate(result) ? result : "";
}

export function dayOffset(start, end) {
  return (Date.parse(end) - Date.parse(start)) / DAY;
}

export function dateLabel(date, full = false) {
  return validDate(date) ? (full ? labels : short).format(new Date(date)) : "";
}

export function dateRange(start, end) {
  return [...new Set([dateLabel(start), dateLabel(end)].filter(Boolean))].join(" – ");
}

export function naturalDateRange(start, end) {
  const first = validDate(start) ? start : "";
  const last = validDate(end) ? end : "";
  if (!first && !last) return "";
  if (!first || !last || first === last) return long.format(new Date(first || last));
  const left = first.slice(0, 7) === last.slice(0, 7) ? String(Number(first.slice(8))) :
    (first.slice(0, 4) === last.slice(0, 4) ? month : long).format(new Date(first));
  return left + " – " + long.format(new Date(last));
}

export function todayKey(now = new Date()) {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((value, index) => String(value).padStart(index ? 2 : 4, "0")).join("-");
}

export function validateDates(start, end) {
  if ((start && !validDate(start)) || (end && !validDate(end))) throw new Error("Inserisci una data di calendario valida.");
  if (end && (!start || end < start)) throw new Error("La fine richiede un inizio e non può precederlo.");
}
