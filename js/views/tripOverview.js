import { escape as e, completion, totals, formatMoney, dayDate, expenseItems } from "../notebookModel.js";
import { dateLabel, naturalDateRange, validDate, validTime, dayOffset, todayKey } from "../calendar.js";
import { boardLabel, DIRECTIONS, overviewStatus, recentNotes, transportLegs } from "../tripDetails.js";
import { noteMarkup } from "../components/notebookEditor.js";
import { icon } from "../components/icons.js";
import { tripCover } from "../tripCover.js";

const button = (action, label, id = "", css = "quiet") =>
  `<button type="button" class="${css}" data-action="${action}" data-id="${e(id)}">${label}</button>`;
const when = new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
const monthYear = new Intl.DateTimeFormat("it-IT", { month: "long", year: "numeric", timeZone: "UTC" });
const weekday = new Intl.DateTimeFormat("it-IT", { weekday: "long", timeZone: "UTC" });

export function journalEditor(text = "", id = "", expanded = false) {
  return `<form class="journal-form" data-form="journal" data-id="${e(id)}" data-expanded="${expanded}">
    <label class="field"><span>${id ? "Modifica appunto" : "Nuovo appunto"}</span><textarea name="text" rows="${id ? 5 : 2}" required placeholder="Scrivi un appunto…">${e(text)}</textarea></label>
    <p class="form-error" data-error role="alert" hidden></p>
    <div class="form-actions"><button type="submit" class="primary">${id ? "Salva" : "Aggiungi appunto"}</button></div>
  </form>`;
}

export function journalRow(note, full = false) {
  const preview = !full && note.text.length > 420;
  return `<article class="journal-entry" data-journal="${e(note.id)}">
    <header><time datetime="${e(note.createdAt)}">${e(when.format(new Date(note.createdAt)))}</time>${button("read-journal", "Apri appunto", note.id)}</header>
    <div class="note-copy">${noteMarkup(preview ? note.text.slice(0, 420).replace(/\s+\S*$/, "") + "…" : note.text, note.id, preview ? "preview" : "journal")}</div>
  </article>`;
}

export function journalDetail(note) {
  return `<time class="muted" datetime="${e(note.createdAt)}">${e(when.format(new Date(note.createdAt)))}</time>
    <div class="note-copy">${noteMarkup(note.text, note.id, "journal")}</div>
    <div class="dialog-buttons">${button("delete-journal", "Elimina", note.id, "quiet danger")}${button("edit-journal", "Modifica", note.id, "primary")}</div>`;
}

export function paymentLabel(item, trip) {
  if (item.cost === null) return "";
  if (item.paid === null) return "Pagamento non indicato";
  if (item.paid === item.cost) return "Pagato";
  if (item.paid === 0) return "Da pagare";
  return formatMoney(item.cost - item.paid, item.currency || trip.currency) + " da pagare";
}

export function logisticsMarkup(item, trip, data, detail = false) {
  const date = dayDate(trip, data.days.find(day => day.id === item.dayId)) || item.date;
  if (item.profile === "transport") {
    const legs = transportLegs({ ...item, date });
    const content = legs.map(leg => {
      const direction = DIRECTIONS[leg.direction];
      const moments = [
        [dateLabel(leg.date), leg.time, leg.from].filter(Boolean).join(" "),
        [leg.endDate !== leg.date ? dateLabel(leg.endDate) : "", leg.endTime, leg.to].filter(Boolean).join(" ")
      ];
      return moments.some(Boolean) || direction ? `<span class="logistic-leg">${direction ? `<small>${e(direction)}</small>` : ""}${moments.map(e).filter(Boolean).join(" → ")}</span>` : "";
    }).join("");
    const stops = (item.legacy?.stops || []).filter(stop => stop?.label === "Scalo").map(stop =>
      `<span class="logistic-leg">${e(["Scalo", item.legacy.values?.stopover?.location || item.legacy.values?.stopoverLocation, dateLabel(stop.date), stop.time].filter(Boolean).join(" · "))}</span>`
    ).join("");
    return content + stops;
  }
  if (item.profile === "stay") {
    const nights = validDate(date) && validDate(item.endDate) ? dayOffset(date, item.endDate) : null;
    const place = item.stay?.location || item.legacy?.values?.location || item.legacy?.values?.city;
    const parts = detail ? [
      place,
      date || item.time ? ["Check-in", dateLabel(date), item.time].filter(Boolean).join(" · ") : "",
      item.endDate || item.endTime ? ["Check-out", dateLabel(item.endDate), item.endTime].filter(Boolean).join(" · ") : ""
    ] : [naturalDateRange(date, item.endDate)];
    parts.push(nights > 0 ? nights + (nights === 1 ? " notte" : " notti") : "", boardLabel(item));
    return parts.some(Boolean) ? `<span class="logistic-leg">${e(parts.filter(Boolean).join(" · "))}</span>` : "";
  }
  return "";
}

function chronological(a, b) {
  const date = leg => validDate(leg.date) ? leg.date : validDate(leg.endDate) ? leg.endDate : "9999";
  const time = leg => validTime(leg.time) ? leg.time : "~";
  return date(a).localeCompare(date(b)) || time(a).localeCompare(time(b)) || a.item.order - b.item.order;
}

export function overviewLegs(items, dates) {
  return items.filter(item => item.profile === "transport").flatMap(item => {
    const entries = transportLegs({ ...item, date: dates.get(item.id) });
    const populated = entries.filter(leg => [leg.date, leg.time, leg.endDate, leg.endTime, leg.from, leg.to, leg.direction].some(Boolean));
    return (populated.length ? populated : entries.slice(0, 1)).map(leg => ({ ...leg, item }));
  }).sort(chronological);
}

function itemDates(trip, data, days) {
  return new Map(data.items.map(item => [item.id, dayDate(trip, days.get(item.dayId)) || item.date]));
}

const departureClocks = new Map();

function departureInstant(leg) {
  const zone = leg.departureTimeZone || leg.timeZone || leg.item.legacy?.values?.departureTimeZone;
  if (typeof zone !== "string" || !zone || !validTime(leg.time)) return null;
  if (!departureClocks.has(zone)) {
    try {
      const format = new Intl.DateTimeFormat("sv-SE", {
        timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
      });
      departureClocks.set(zone, time => format.format(time).replace(" ", "T"));
    } catch { departureClocks.set(zone, null); }
  }
  const wallClock = departureClocks.get(zone);
  if (!wallClock) return null;
  const departure = leg.date + "T" + leg.time;
  const timestamp = Date.parse(departure + "Z");
  // Check both sides of daylight-saving changes. For repeated times, use the earlier instant.
  const probes = [-36, 0, 36].map(hours => timestamp + hours * 3_600_000);
  const candidates = probes.map(probe => timestamp + probe - Date.parse(wallClock(probe) + "Z"))
    .filter(candidate => wallClock(candidate) === departure);
  return candidates.length ? Math.min(...candidates) : null;
}

function nextTransportIndex(trip, legs, now, today) {
  if (!validDate(trip.startDate) || !validDate(trip.endDate) || today < trip.startDate || today > trip.endDate) return -1;
  let next = -1;
  let nextInstant = null;
  for (const [index, leg] of legs.entries()) {
    if (!validDate(leg.date)) continue;
    const instant = departureInstant(leg);
    if (instant === null ? leg.date <= today : instant <= now.getTime()) continue;
    if (next === -1 || instant !== null && nextInstant !== null && instant < nextInstant) {
      next = index;
      nextInstant = instant;
    }
  }
  return next;
}

export function overviewTimeKey(trip, data, now = new Date()) {
  const today = todayKey(now);
  if (!validDate(trip.startDate) || !validDate(trip.endDate) || today < trip.startDate || today > trip.endDate) return today;
  const days = new Map(data.days.map(day => [day.id, day]));
  return today + ":" + nextTransportIndex(trip, overviewLegs(data.items, itemDates(trip, data, days)), now, today);
}

function endpoint(time, place, caption) {
  return `<span class="endpoint">${time ? `<b class="clock">${e(time)}</b>` : ""}${place ? `<span class="place">${e(place)}</span>` : ""}
    ${time || place ? `<span class="overview-sr">${caption}</span>` : ""}</span>`;
}

const transportModes = { flight: "Volo", train: "Treno", bus: "Autobus", ferry: "Traghetto", car: "Auto" };

function transportRow(leg, next) {
  const { item, date, endDate, time, endTime, from, to } = leg;
  const direction = DIRECTIONS[leg.direction];
  const mode = transportModes[leg.mode || item.transport?.mode] || (item.legacy?.source === "flights" ? "Volo" : "");
  const label = direction ? (mode && !(mode === "Volo" && leg.direction === "intermediate") ? mode + " · " +
    (leg.direction === "intermediate" ? "Intermedio" : direction) : direction) : mode || item.title;
  const day = dateLabel(date, true);
  const otherDay = endDate !== date ? dateLabel(endDate, true) : "";
  return `<li>${button("read-item", `<span class="route-caption"><b>${e(label)}</b>${day ? `<time datetime="${e(date)}">${e(day)}</time>` : ""}
    ${next ? '<span class="next-route">Prossimo</span>' : ""}${icon("next", 14)}</span>
    ${time || endTime || from || to ? `<span class="route-points">${endpoint(time, from, "Partenza")}<span class="route-arrow">${(time || from) && (endTime || to) ? icon("forward", 18) : ""}</span>${endpoint(endTime, to, "Arrivo")}</span>` : ""}
    ${otherDay ? `<span class="arrival-next">Arrivo <time datetime="${e(endDate)}">${e(otherDay)}</time></span>` : ""}
    ${label !== item.title ? `<span class="overview-sr">${e(item.title)}</span>` : ""}`, item.id, next ? "summary-entry entry-next" : "summary-entry")}</li>`;
}

function stayRow({ item, date, place }, trip) {
  const end = item.endDate;
  const startKnown = validDate(date);
  const endKnown = validDate(end);
  const nights = startKnown && endKnown ? dayOffset(date, end) : null;
  const sameMonth = startKnown && endKnown && date.slice(0, 7) === end.slice(0, 7);
  const crossYear = startKnown && endKnown && date.slice(0, 4) !== end.slice(0, 4);
  const shortDate = value => new Intl.DateTimeFormat("it-IT", {
    timeZone: "UTC", day: "numeric", month: "short", ...(crossYear ? { year: "numeric" } : {})
  }).format(new Date(value));
  const dates = sameMonth && date !== end ? Number(date.slice(8)) + "–" + shortDate(end) :
    [date, end].filter(validDate).filter((value, i, all) => all.indexOf(value) === i).map(shortDate).join(" – ");
  const duration = nights > 0 ? nights + (nights === 1 ? " notte" : " notti") : "";
  const board = boardLabel(item);
  return `<li>${button("read-item", `<span class="stay-date"><b>${crossYear ? `<span>${e(shortDate(date))}</span><span>– ${e(shortDate(end))}</span>` : e(dates || "Da definire")}</b>
      ${duration ? `<small>${e(duration)}</small>` : ""}</span>
    <span class="stay-copy"><strong>${e(item.title)}</strong>${place ? `<span>${e(place)}</span>` : ""}${board ? `<span>${e(board)}</span>` : ""}</span>
    <span class="stay-meta">${icon("next", 15)}${item.cost == null ? "" : `<span class="stay-price">${e(formatMoney(item.cost, item.currency || trip.currency))}</span>`}</span>`,
    item.id, crossYear ? "summary-entry stay-card stay-cross-year" : "summary-entry stay-card")}</li>`;
}

function sectionTitle(title, name, extra = "", count = 0) {
  return `<header class="section-head"><span class="section-icon">${icon(name, 17)}</span><h2>${title}${count ? ` <span class="section-count">${count}</span>` : ""}</h2>${extra}</header>`;
}

function logisticsBlock(title, name, rows, itemName, expanded, nextIndex = -1) {
  if (!rows.length) return "";
  const isHidden = index => rows.length > 4 && index >= 2 && index < rows.length - 1 && index !== nextIndex;
  const firstHidden = rows.findIndex((_, index) => isHidden(index));
  const hiddenCount = rows.filter((_, index) => isHidden(index)).length;
  const id = "overview-" + name;
  const control = firstHidden < 0 ? "" : `<li><button type="button" class="more" data-action="toggle-overview-list" data-id="${name}"
    aria-expanded="${expanded}" aria-controls="${id}" data-more="Mostra altri ${hiddenCount} ${itemName}" data-less="Mostra meno ${itemName}">
    <span>${expanded ? "Mostra meno " + itemName : `Mostra altri ${hiddenCount} ${itemName}`}</span>${icon("next", 15)}</button></li>`;
  return `<section class="summary-section ${name}">${sectionTitle(title, name, "", rows.length)}
    <ul class="summary-list" id="${id}">${rows.map((row, index) => (index === firstHidden ? control : "") +
    (isHidden(index) ? row.replace("<li>", `<li data-overview-extra${expanded ? "" : " hidden"}>`) : row)).join("")}</ul></section>`;
}

function dateTile(label, value, sharedMonth) {
  if (!validDate(value)) return `<div class="date-tile"><span>${label}</span><span class="date-missing">Da definire</span></div>`;
  const day = new Date(value);
  return `<div class="date-tile"><span>${label}</span><time datetime="${e(value)}" aria-label="${e(dateLabel(value, true) + " " + value.slice(0, 4))}">
    <b>${day.getUTCDate()}</b><span class="${sharedMonth ? "weekday" : "month-year"}">${e((sharedMonth ? weekday : monthYear).format(day))}</span></time>
    ${sharedMonth ? "" : `<span class="weekday" aria-hidden="true">${e(weekday.format(day))}</span>`}</div>`;
}

function hero(trip, today) {
  const cover = tripCover(trip);
  const start = validDate(trip.startDate) ? trip.startDate : "";
  const end = validDate(trip.endDate) ? trip.endDate : "";
  const sharedMonth = start && start.slice(0, 7) === end.slice(0, 7);
  const { label, length } = overviewStatus(trip, today);
  const until = start && start > today ? dayOffset(today, start) : 0;
  const day = length && today >= start && today <= end ? dayOffset(start, today) + 1 : 0;
  const status = start && !end && start < today ? "Ritorno da definire" : label;
  const metric = (number, unit) => `<span class="hero-metric"><b>${number}</b>${unit}</span>`;
  return `<header class="summary-hero${cover.photo ? " photo" : ""}" data-color="${cover.color}">
    ${cover.photo ? `<img class="hero-image" src="${e(cover.photo)}" alt="">` : ""}
    <div class="hero-facts">
      ${until <= 1 ? `<span class="summary-status">${icon("itinerary", 14)}${e(status)}</span>` : ""}
      ${until ? metric(until, until === 1 ? "giorno alla partenza" : "giorni alla partenza") : ""}
      ${length ? metric(length, length === 1 ? "giorno di viaggio" : "giorni di viaggio") : ""}
    </div><h1 id="page-title">${e(trip.name)}</h1>
    ${start || end ? `<div class="date-group"><div class="date-heading">
      ${sharedMonth ? `<span>${e(monthYear.format(new Date(start)))}</span>` : ""}
      ${button("edit-trip", icon("edit", 15) + (start && end ? "Modifica date" : "Completa date"), trip.id, "date-edit")}
    </div><div class="dates">${dateTile("Partenza", start, sharedMonth)}${dateTile("Ritorno", end, sharedMonth)}</div></div>` :
    button("edit-trip", icon("plus", 16) + "Aggiungi le date", trip.id, "date-edit date-add")}
    ${day ? `<progress class="trip-progress" value="${day}" max="${length}" aria-label="Giorno ${day} di ${length}"></progress>` : ""}
  </header>`;
}

function shortcuts(trip, items, base) {
  if (!items.length) return "";
  const count = completion(items);
  const open = count.total - count.done;
  const costs = totals(items, trip);
  const unknown = expenseItems(items).some(item => item.paid === null);
  const amounts = key => costs.filter(total => key === "total" || total[key] > 0)
    .map(total => e(formatMoney(total[key], total.currency))).join(" · ");
  const due = amounts("due");
  const heading = (title, name) => `<span class="shortcut-heading">${icon(name, 15)}${title}${icon("next", 13)}</span>`;
  return `<div class="shortcuts">
    <a class="shortcut" href="${base}/notebook" data-action="todo-shortcut">${heading("Da fare", "check")}<strong>${open}</strong>
      <small>${open === 1 ? "Attività aperta" : "Attività aperte"}</small></a>
    <div class="shortcut expense-shortcut"><a href="${base}/expenses" data-action="expense-shortcut">${heading("Spese", "expenses")}
      <strong>${amounts("total") || "—"}</strong>${due ? "" : `<small>${costs.length ? "Totale registrato" : "Nessuna spesa"}</small>`}</a>
      ${due ? `<a href="${base}/expenses/due" data-action="expense-shortcut"><small>${due} da pagare</small></a>` : ""}
      ${unknown ? '<small class="payment-unknown">Pagamenti non indicati</small>' : ""}</div>
  </div>`;
}

function starter(legs, stays, hasInformation) {
  const steps = [
    !legs.length && button("new-logistics", icon("route") + "Aggiungi un volo", "transport", "quiet"),
    !stays.length && button("new-logistics", icon("stay") + "Aggiungi un soggiorno", "stay", "quiet"),
    !hasInformation && button("new-logistics", icon("pin") + "Aggiungi un’informazione", "normal", "quiet")
  ].filter(Boolean);
  return steps.length ? `<section class="summary-section">${sectionTitle("Organizza il viaggio", "itinerary")}
    <div class="starter">${steps.join("")}</div></section>` : "";
}

function overviewNotes(notes, draft) {
  const viewAll = notes.length ? button("all-journals", "Vedi tutti (" + notes.length + ")", "", "quiet all-notes") : "";
  return `<section class="summary-section summary-notes" id="appunti">${sectionTitle("Appunti", "notes", viewAll)}
    <div class="note-box"><form class="note-composer" data-form="journal">
      <label class="overview-sr" for="quick-journal">Scrivi un appunto</label>
      <textarea id="quick-journal" name="text" rows="2" placeholder="Scrivi un appunto…" required>${e(draft)}</textarea>
      <button class="primary" type="submit">Salva</button>
      <p class="form-error" data-error role="alert" hidden></p>
    </form>${notes.slice(0, 2).map(note => `<article class="note-line" data-journal="${e(note.id)}">
      ${button("read-journal", `<time datetime="${e(note.createdAt)}">${e(when.format(new Date(note.createdAt)))}</time><span class="overview-sr"> · Apri appunto</span>`, note.id)}
      <div class="note-copy">${noteMarkup(note.text, note.id, "journal")}</div></article>`).join("")}</div></section>`;
}

export function renderOverview(trip, data, base, draft = "", expanded = new Set(), now = new Date()) {
  const days = new Map(data.days.map(day => [day.id, day]));
  const effective = itemDates(trip, data, days);
  const legs = overviewLegs(data.items, effective);
  const stays = data.items.filter(item => item.profile === "stay").map(item => ({
    item, date: effective.get(item.id), endDate: item.endDate, time: item.time,
    place: item.stay?.location || item.legacy?.values?.location || item.legacy?.values?.city || days.get(item.dayId)?.place
  })).sort(chronological);
  const pinned = data.items.filter(item => item.pinned && !["transport", "stay"].includes(item.profile));
  const today = todayKey(now);
  const next = nextTransportIndex(trip, legs, now, today);
  return `<section aria-labelledby="page-title" class="trip-summary">
    ${hero(trip, today)}${shortcuts(trip, data.items, base)}
    <div class="summary-logistics">
      ${logisticsBlock("Voli e trasporti", "route", legs.map((leg, index) => transportRow(leg, index === next)), "trasporti", expanded.has("route"), next)}
      ${logisticsBlock("Dove dormi", "stay", stays.map(stay => stayRow(stay, trip)), "soggiorni", expanded.has("stay"))}
    </div>
    ${pinned.length ? `<section class="summary-section">${sectionTitle("Informazioni importanti", "pin")}<ul class="summary-list">
      ${pinned.map(item => `<li>${button("read-item", e(item.title) + icon("next", 16), item.id, "summary-entry plain-entry")}</li>`).join("")}</ul></section>` : ""}
    ${starter(legs, stays, data.items.some(item => !["transport", "stay"].includes(item.profile)))}
    ${overviewNotes(recentNotes(data.journals), draft)}
  </section>`;
}
