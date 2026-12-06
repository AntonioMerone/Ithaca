"use strict";

const today = "2026-12-05";
const flight = (id, kind, date, departure, from, arrival, to, end = date, detail = "") =>
  ({ id, kind, date, departure, from, arrival, to, end, detail });
const stay = (id, name, city, start, end, board = "") => ({ id, name, city, start, end, board });
const note = (id, date, text) => ({ id, date, text });
const paris = [
  flight("paris", "Andata", "2027-02-12", "09:15", "Roma Fiumicino", "11:25", "Parigi Orly", undefined, "Bagaglio a mano incluso."),
  flight("paris", "Ritorno", "2027-02-16", "17:10", "Parigi Orly", "19:20", "Roma Fiumicino")
];
const japan = [
  flight("japan", "Andata", "2027-10-12", "14:35", "Roma Fiumicino", "10:15", "Tokyo Haneda", "2027-10-13", "Arrivo al terminal internazionale."),
  flight("okinawa", "Volo intermedio", "2027-10-17", "09:00", "Tokyo Haneda", "11:35", "Naha Okinawa"),
  flight("osaka", "Volo intermedio", "2027-10-21", "10:05", "Naha Okinawa", "12:05", "Osaka Kansai"),
  flight("japan", "Ritorno", "2027-10-24", "12:30", "Osaka Kansai", "20:45", "Roma Fiumicino")
];
const japanStays = [
  stay("shinjuku", "Hotel Shinjuku", "Tokyo", "2027-10-13", "2027-10-17", "Colazione inclusa"),
  stay("naha", "Casa di Naha", "Okinawa", "2027-10-17", "2027-10-21"),
  stay("namba", "Hotel Namba", "Osaka", "2027-10-21", "2027-10-24", "Solo pernottamento")
];
const scenes = [
  { label: "Futuro · Parigi", title: "Parigi", color: "petrol", start: "2027-02-12", end: "2027-02-16", tasks: ["Scaricare la mappa della métro", "Prenotare il Musée d’Orsay", "Controllare il documento", "Salvare la conferma dell’hotel"],
    expenses: [["Volo Roma–Parigi A/R", 259, 259], ["Hôtel des Deux Îles", 480, 180, "paris-hotel"], ["Musée d’Orsay", 32, 0], ["Cena", 28, null]],
    routes: paris, stays: [stay("paris-hotel", "Hôtel des Deux Îles", "Île Saint-Louis · Parigi", "2027-02-12", "2027-02-16", "Colazione inclusa")],
    pins: ["Scaricare la mappa della métro"], notes: [note(1, "2026-12-05T14:30", "Controllare gli orari del museo prima di partire."), note(2, "2026-12-01T18:20", "Biglietti della métro disponibili alle macchinette di Orly."), note(3, "2026-11-24T11:00", "Tenere libera la domenica mattina per passeggiare lungo la Senna.")] },
  { label: "Multidestinazione · Giappone", title: "Giappone", color: "navy", start: "2027-10-12", end: "2027-10-24",
    tasks: ["Scaricare le mappe di Okinawa", "Prenotare TeamLab Borderless", "Controllare il peso del bagaglio"],
    expenses: [["Roma–Giappone A/R", 890, 890], ["Tokyo–Naha", 145, 145], ["Naha–Osaka", 125, 125], ["Hotel Shinjuku", 480, 100, "shinjuku"], ["Casa di Naha", 220, 0, "naha"], ["Hotel Namba", 180, 180, "namba"]],
    routes: japan, stays: japanStays, pins: ["Carta Suica e adattatore"], notes: [note(1, "2026-12-04T20:30", "In Okinawa ritirare l’auto dopo il pranzo."), note(2, "2026-12-01T09:30", "Chiedere se l’hotel di Tokyo può custodire i bagagli.")] },
  { label: "In corso · Val d’Orcia", title: "Val d’Orcia", color: "olive", start: "2026-12-03", end: "2026-12-07",
    tasks: ["Controllare gli orari delle terme"], expenses: [["Agriturismo Il Poggio", 290, 100, "poggio"]],
    routes: [flight("train", "Treno", "2026-12-03", "08:40", "Firenze", "10:00", "Chiusi"),
      flight("train-home", "Treno", "2026-12-07", "17:32", "Chiusi", "18:54", "Firenze")],
    stays: [stay("poggio", "Agriturismo Il Poggio", "San Quirico d’Orcia", "2026-12-03", "2026-12-07", "Colazione inclusa")], notes: [note(1, "2026-12-05T08:30", "Passeggiata a Bagno Vignoni nel pomeriggio.")] },
  { label: "Appena creato · Islanda", title: "Islanda", color: "petrol" },
  { label: "Concluso · Londra", title: "Londra", color: "earth", start: "2026-09-10", end: "2026-09-14", expenses: [["Roma–Londra A/R", 210, 210], ["The Hoxton", 390, 390, "hoxton"]],
    routes: [flight("london", "Andata", "2026-09-10", "08:00", "Roma Fiumicino", "09:40", "Londra Heathrow"), flight("london", "Ritorno", "2026-09-14", "17:30", "Londra Heathrow", "21:00", "Roma Fiumicino")],
    stays: [stay("hoxton", "The Hoxton", "Southwark", "2026-09-10", "2026-09-14")], notes: [note(1, "2026-09-14T15:22", "Tornare al mercato di Borough alla prossima visita.")] },
  { label: "Copertina fotografica · Lisbona", title: "Lisbona", color: "terracotta", photo: "lisbona.jpg", start: "2026-12-06", end: "2026-12-10", tasks: ["Scaricare il biglietto"], expenses: [["Alfama Guest House", 310, 120, "alfama"]],
    routes: [flight("lisbon", "Andata", "2026-12-06", "12:30", "Milano Malpensa", "14:15", "Lisbona")],
    stays: [stay("alfama", "Alfama Guest House", "Lisbona", "2026-12-06", "2026-12-10", "Colazione inclusa")], pins: ["Belvedere di Santa Luzia"] },
  { label: "Molte tratte · Sud-est asiatico", title: "Sud-est asiatico", color: "lavender", start: "2027-01-05", end: "2027-01-28",
    tasks: ["Scaricare le conferme", "Salvare i biglietti del traghetto"],
    expenses: [["Roma–Bangkok A/R", 910, 910], ["Baan Wanglang", 160, 160, "baan"],
      ["Tamarind Village", 190, 160, "tamarind"], ["Hanoi Garden Hotel", 120, 80, "hanoi-hotel"],
      ["Maison De Camille", 170, 0, "maison"], ["Ari Boutique", 140, 0, "ari"]],
    routes: [flight("asia", "Andata", "2027-01-05", "14:00", "Roma Fiumicino", "06:20", "Bangkok", "2027-01-06"),
      flight("chiangmai", "Volo intermedio", "2027-01-09", "08:10", "Bangkok", "09:25", "Chiang Mai"),
      flight("hanoi", "Volo intermedio", "2027-01-13", "13:40", "Chiang Mai", "15:20", "Hanoi"),
      flight("ferry", "Traghetto", "2027-01-17", "09:00", "Hải Phòng", "10:15", "Cát Bà"),
      flight("saigon", "Volo intermedio", "2027-01-20", "10:50", "Hải Phòng", "13:00", "Ho Chi Minh"),
      flight("bangkok", "Volo intermedio", "2027-01-24", "12:00", "Ho Chi Minh", "13:30", "Bangkok"),
      flight("asia", "Ritorno", "2027-01-28", "00:20", "Bangkok", "07:15", "Roma Fiumicino")],
    stays: [stay("baan", "Baan Wanglang", "Bangkok", "2027-01-06", "2027-01-09"),
      stay("tamarind", "Tamarind Village", "Chiang Mai", "2027-01-09", "2027-01-13", "Colazione inclusa"),
      stay("hanoi-hotel", "Hanoi Garden Hotel", "Hanoi", "2027-01-13", "2027-01-17"),
      stay("catba", "Cát Bà Homestay", "Cát Bà", "2027-01-17", "2027-01-20"),
      stay("maison", "Maison De Camille", "Ho Chi Minh", "2027-01-20", "2027-01-24", "Colazione inclusa"),
      stay("ari", "Ari Boutique", "Bangkok", "2027-01-24", "2027-01-28")], notes: [note(1, "2026-12-05T09:10", "Tenere le conferme dei traghetti disponibili offline.")] },
  { label: "Partenza oggi · Atene", title: "Atene", color: "navy", start: today, end: "2026-12-08",
    routes: [flight("athens", "Andata", today, "09:45", "Roma Fiumicino", "12:40", "Atene")], tasks: ["Comprare il biglietto metro"] },
  { label: "Una sola data · Porto", title: "Porto", color: "olive", start: "2027-04-04",
    stays: [stay("porto-hotel", "Casa da Música", "Porto", "2027-04-04", "", "")] },
  { label: "Cambio d’anno · Edimburgo", title: "Edimburgo", color: "earth", start: "2026-12-28", end: "2027-01-03",
    stays: [stay("old-town", "Old Town Chambers", "Edimburgo", "2026-12-28", "2027-01-03")] },
  { label: "Cambio di mese · Copenaghen", title: "Copenaghen", color: "navy", start: "2027-05-29", end: "2027-06-02" }
];
for (const scene of scenes) {
  scene.routes ??= [];
  scene.stays ??= [];
  scene.tasks ??= [];
  scene.expenses ??= [];
  scene.pins ??= [];
  scene.notes ??= [];
}
const icons = {
  back: '<path d="M19 12H5m7-7-7 7 7 7"/>', arrow: '<path d="M5 12h14m-7-7 7 7-7 7"/>',
  next: '<path d="m9 6 6 6-6 6"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  home: '<path d="M4 10l8-6 8 6v9H4zM9 19v-5h6v5"/>',
  note: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 8h6m-6 4h6m-6 4h3"/>',
  date: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 10h16"/>',
  wallet: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M4 9V7a2 2 0 0 1 1.5-2l11-2M16 13h4m-5 0h.01"/>',
  route: '<circle cx="7" cy="5" r="2"/><circle cx="17" cy="19" r="2"/><path d="M9 5h7a4 4 0 0 1 0 8H8a3 3 0 0 0 0 6h7"/>',
  stay: '<path d="M3 19V8m18 11v-6a2 2 0 0 0-2-2h-9v5M3 16h18M6 11h1"/>',
  check: '<path d="m5 12 4 4 10-10"/>', pin: '<path d="m12 20 1-5m-6-2 2-2 1-5m0-2h7m-2 2 1 5 2 2H7"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  edit: '<path d="m13 7 4 4M5 19l4.5-1 9-9a2 2 0 0 0-3-3l-9 9L5 19Z"/>'
};
const icon = (name, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const e = value => String(value ?? "").replace(/[&<>"']/g, x => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[x]));
const d = value => new Date(value + "T12:00:00Z");
const fmt = (value, options) => value ? new Intl.DateTimeFormat("it-IT", { ...options, timeZone: "UTC" }).format(d(value)) : "";
const dayOf = value => fmt(value, { weekday: "long", day: "numeric", month: "long" });
const fullDay = value => fmt(value, { day: "numeric", month: "long", year: "numeric" });
const gap = (start, end) => Math.round((d(end) - d(start)) / 86400000);
const money = value => new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(value);
const ordered = (items, key) => [...items].sort((a, b) =>
  (a[key] || "9999").localeCompare(b[key] || "9999") || (a.departure || "~").localeCompare(b.departure || "~"));
const selected = document.querySelector("#scenario");
const main = document.querySelector("#summary");
const dialog = document.querySelector("#detail");
const dialogBody = document.querySelector("#dialog-body");
const announce = message => { document.querySelector("#announcement").textContent = message; };
let scene = scenes[0];
let noteId = 100;
let dialogReturn;
const expanded = new Set();

selected.innerHTML = scenes.map((item, index) => `<option value="${index}">${e(item.label)}</option>`).join("");
const action = (name, label, css = "quiet", id = "") => `<button class="${css}" type="button" data-action="${name}" data-id="${e(id)}">${label}</button>`;
document.querySelector(".back").innerHTML = icon("back", 17) + "I miei viaggi";
document.querySelector("#close-dialog").innerHTML = icon("close", 21);
document.querySelector("#tabs").innerHTML =
  '<button class="tab" type="button" data-action="summary" aria-current="page">' + icon("home") + "Riepilogo</button>" +
  action("notes", icon("note") + "Note", "tab") +
  '<button class="add" type="button" aria-label="Aggiungi" data-action="add">' + icon("plus", 24) + "</button>" +
  action("itinerary", icon("date") + "Itinerario", "tab") + action("expenses", icon("wallet") + "Spese", "tab");

function temporal(trip) {
  const { start, end } = trip;
  const length = start && end ? gap(start, end) + 1 : 0;
  if (!start && !end) return { text: "Date da definire", length };
  if (start && start > today) {
    const days = gap(today, start);
    return { text: days === 1 ? "Partenza domani" : "", days, length };
  }
  if (start === today) return { text: "Si parte oggi", length };
  if (start && end && end < today) return { text: "Viaggio concluso", length };
  if (start && end) {
    const day = gap(start, today) + 1;
    return { text: day === length ? "Ultimo giorno" : `Giorno ${day} di ${length}`, day, length };
  }
  return { text: "Una data definita", length };
}

function dateTile(label, value, sharedMonth) {
  if (!value) return `<div class="date-tile"><span>${label}</span><span class="date-missing">Da definire</span></div>`;
  const weekday = fmt(value, { weekday: "long" });
  return `<div class="date-tile"><span>${label}</span><time datetime="${value}" aria-label="${weekday} ${fullDay(value)}">
    <b>${fmt(value, { day: "numeric" })}</b>${sharedMonth ? `<span class="weekday">${weekday}</span>` :
      `<span class="month-year">${fmt(value, { month: "long", year: "numeric" })}</span>`}</time>
    ${sharedMonth ? "" : `<span class="weekday" aria-hidden="true">${weekday}</span>`}</div>`;
}

function hero() {
  const { text, day, days, length } = temporal(scene);
  const { start, end } = scene;
  const sharedMonth = start && end && start.slice(0, 7) === end.slice(0, 7);
  const metric = (value, label) => `<span class="hero-metric"><b>${value}</b>${label}</span>`;
  return `<header class="hero${scene.photo ? " photo" : ""}" data-color="${scene.color}">
    ${scene.photo ? `<img class="hero-image" src="${scene.photo}" alt="">` : ""}
    <div class="hero-facts">
      ${text ? `<span class="hero-status">${icon("date", 14)}${text}</span>` : metric(days, "giorni alla partenza")}
      ${days === 1 ? metric(days, "giorno alla partenza") : ""}
      ${length ? metric(length, length === 1 ? "giorno di viaggio" : "giorni di viaggio") : ""}
    </div>
    <h1>${e(scene.title)}</h1>
    ${start || end ? `<div class="date-group"><div class="date-heading">
      ${sharedMonth ? `<span>${fmt(start, { month: "long", year: "numeric" })}</span>` : ""}
      ${action("dates", icon("edit", 15) + (start && end ? "Modifica date" : "Completa date"), "date-edit")}
      </div><div class="dates">${dateTile("Partenza", start, sharedMonth)}${dateTile("Ritorno", end, sharedMonth)}</div></div>` :
      action("dates", icon("plus", 16) + "Aggiungi le date", "quiet-light")}
    ${day ? `<progress class="trip-progress" value="${day}" max="${length}" aria-label="Giorno ${day} di ${length}"></progress>` : ""}
  </header>`;
}

function expenseTotals() {
  const totals = { total: 0, paid: 0, due: 0, unknown: 0, hasUnknown: false };
  for (const [, cost, paid] of scene.expenses) {
    totals.total += cost;
    if (paid == null) {
      totals.unknown += cost;
      totals.hasUnknown = true;
    } else {
      totals.paid += paid;
      totals.due += cost - paid;
    }
  }
  return totals;
}

function shortcuts() {
  if (!scene.tasks.length && !scene.expenses.length) return "";
  const {total, due, hasUnknown} = expenseTotals();
  const item = (name, label, img, value, caption, extra = "") => action(name,
    `<span class="shortcut-heading">${icon(img, 15)}${label}${icon("next", 13)}</span><strong>${value}</strong><small>${caption}</small>${extra}`, "shortcut");
  return `<div class="shortcuts">
    ${item("tasks", "Da fare", "check", scene.tasks.length, scene.tasks.length === 1 ? "Attività aperta" : "Attività aperte")}
    ${item("expenses", "Spese", "wallet", scene.expenses.length ? money(total) : "—",
      due ? money(due) + " da pagare" : scene.expenses.length ? "Totale registrato" : "Nessuna spesa",
      hasUnknown ? '<small class="payment-unknown">Pagamenti non indicati</small>' : "")}</div>`;
}
const head = (title, img, end = "", count) => `<header class="section-head"><span class="section-icon">${icon(img, 17)}</span>
  <h2>${title}${count ? ` <span class="section-count">${count}</span>` : ""}</h2>${end}</header>`;

function routeRow(route, next) {
  const endpoint = (time, place) => `<span class="endpoint">${time ? `<b class="clock">${e(time)}</b>` : ""}<span class="place">${e(place)}</span></span>`;
  return `<li>${action("route",
    `<span class="route-caption"><b>${e(route.kind)}</b>${e(dayOf(route.date))}${next ? '<span class="next-route">Prossimo</span>' : ""}${icon("next", 14)}</span>
    <span class="route-points">${endpoint(route.departure, route.from)}<span class="route-arrow">${icon("arrow", 18)}</span>${endpoint(route.arrival, route.to)}</span>
    ${route.end && route.end !== route.date ? `<span class="arrival-next">Arrivo ${e(dayOf(route.end))}</span>` : ""}`, next ? "entry entry-next" : "entry", route.id)}</li>`;
}

function stayRow(place) {
  const { id, start, end, name, city, board } = place;
  const cost = scene.expenses.find(row => row[3] === id)?.[1];
  const nights = start && end ? gap(start, end) : null;
  const sameMonth = start && end && start.slice(0, 7) === end.slice(0, 7);
  const crossYear = start && end && start.slice(0, 4) !== end.slice(0, 4);
  const smallDate = value => fmt(value, { day: "numeric", month: "short", ...(crossYear ? { year: "numeric" } : {}) });
  const dates = sameMonth ? `${Number(start.slice(8))}–${Number(end.slice(8))} ${fmt(start, { month: "short" })}` :
    [smallDate(start), smallDate(end)].filter(Boolean).join(" – ");
  return `<li>${action("stay", `<span class="stay-date"><b>${crossYear ?
    `<span>${e(smallDate(start))}</span><span>– ${e(smallDate(end))}</span>` : e(dates || "Da definire")}</b>
    ${nights == null ? "" : `<small>${nights} ${nights === 1 ? "notte" : "notti"}</small>`}</span>
    <span class="stay-copy"><strong>${e(name)}</strong>${city ? `<span>${e(city)}</span>` : ""}${board ? `<span>${e(board)}</span>` : ""}</span>
    <span class="stay-meta">${icon("next", 15)}${cost == null ? "" : `<span class="stay-price">${money(cost)}</span>`}</span>`, crossYear ? "entry stay-row stay-cross-year" : "entry stay-row", id)}</li>`;
}

function listSection({ name, title, iconName, rows, itemName, className = "" }) {
  if (!rows.length) return "";
  const compact = rows.length > 4;
  const isExpanded = expanded.has(name);
  const content = compact ? rows.slice(0, 2).join("") + `<li class="more-row">
    <button type="button" class="more" aria-expanded="${isExpanded}" aria-controls="${name}-list" data-action="toggle-list" data-id="${name}">
      ${isExpanded ? "Mostra meno " + itemName : `Mostra altri ${rows.length - 3} ${itemName}`}${icon("next", 15)}
    </button></li>` + (isExpanded ? rows.slice(2, -1).join("") : "") + rows.at(-1) : rows.join("");
  return `<section class="section ${className}">${head(title, iconName, "", rows.length)}
    <ul class="list ${name}-list" id="${name}-list">${content}</ul></section>`;
}

function noteDate(value) {
  const [day, time] = value.split("T");
  return fmt(day, { day: "numeric", month: "long" }) + " · " + time.slice(0, 5);
}
function notesList(limit) {
  const sorted = [...scene.notes].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  return `<ul class="notes-preview">${sorted.slice(0, limit).map(item =>
    `<li>${action("note-detail", `<time datetime="${item.date}">${noteDate(item.date)}</time><span>${e(item.text)}</span>`, "note-line", item.id)}</li>`).join("")}</ul>`;
}
const firstSteps = [
  ["new-route", "route", "Aggiungi un volo"], ["new-stay", "stay", "Aggiungi un soggiorno"],
  ["new-info", "pin", "Aggiungi un’informazione"]
];
function starter() {
  const missing = firstSteps.filter(([key]) => key === "new-route" ? !scene.routes.length :
    key === "new-stay" ? !scene.stays.length : !scene.pins.length && !scene.tasks.length && !scene.expenses.length);
  return missing.length ? `<section class="section">${head("Organizza il viaggio", "date")}
    <div class="starter">${missing.map(([key, img, label]) => action(key, icon(img) + label)).join("")}</div></section>` : "";
}
function render() {
  const routes = ordered(scene.routes, "date");
  const next = temporal(scene).day ? routes.find(route => route.date > today) : undefined;
  const transport = listSection({ name: "route", title: "Voli e trasporti", iconName: "route", itemName: "trasporti",
    rows: routes.map(route => routeRow(route, route === next)) });
  const hotels = listSection({ name: "stay", title: "Dove dormi", iconName: "stay", itemName: "soggiorni", className: "lodging",
    rows: ordered(scene.stays, "start").map(stayRow) });
  main.innerHTML = hero() + shortcuts() + `<div class="logistics">
    ${transport}${hotels}
    </div>` + starter() +
    (scene.pins.length ? `<section class="section">${head("Informazioni importanti", "pin")}<ul class="list">
      ${scene.pins.map((text, index) => `<li>${action("pin", e(text) + icon("next", 15), "entry plain-entry", index)}</li>`).join("")}</ul></section>` : "") +
    `<section class="section notes">${head("Appunti", "note", scene.notes.length ? action("notes", `Vedi tutti (${scene.notes.length})`, "all-notes") : "")}
      <div class="note-box"><form class="note-composer" data-form="quick-note">
        <label class="sr-only" for="quick-note">Scrivi un appunto</label><textarea id="quick-note" name="text" rows="2" placeholder="Scrivi un appunto…" required></textarea>
        <button class="primary" type="submit">Salva</button></form>
      ${scene.notes.length ? notesList(2) : ""}</div></section>`;
}
function open(title, html) {
  document.querySelector("#dialog-title").textContent = title;
  dialogBody.innerHTML = html;
  if (!dialog.open) {
    dialogReturn = document.activeElement;
    dialog.showModal();
  }
  dialog.scrollTop = 0;
  document.querySelector("#close-dialog").focus();
}
dialog.addEventListener("close", () => { if (dialogReturn?.isConnected) dialogReturn.focus(); });
function switchScene(value) {
  scene = scenes[Number(value)];
  expanded.clear();
  selected.value = value;
  if (dialog.open) dialog.close();
  render();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}
selected.addEventListener("change", () => switchScene(selected.value));

function input(name, label, type = "text", value = "", required = false) {
  return `<label>${label}<input name="${name}" type="${type}" value="${e(value)}"${required ? " required" : ""}></label>`;
}
function form(type, fields, id = "") {
  return `<form data-form="${type}" data-id="${e(id)}" class="fields">${fields}<p role="alert" hidden></p>
    <div class="dialog-actions"><button class="primary" type="submit">Salva</button></div></form>`;
}
const actionList = (values, get) => `<ul class="scene-list">${values.map((value, index) => `<li>${get(value, index)}</li>`).join("")}</ul>`;
const itemList = rows => `<ul class="record-detail">${rows.map(row => `<li>${row}</li>`).join("")}</ul>`;

document.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const { action: command, id } = button.dataset;
  switch (command) {
    case "home":
      open("I miei viaggi", actionList(scenes, (value, index) => action("scene", e(value.title) + icon("next", 15), "quiet", index)));
      break;
    case "scene": switchScene(id); break;
    case "summary": window.scrollTo(0, 0); main.focus({ preventScroll: true }); break;
    case "toggle-list": {
      if (expanded.has(id)) expanded.delete(id);
      else expanded.add(id);
      const draft = document.querySelector("#quick-note").value;
      const top = button.getBoundingClientRect().top;
      render();
      document.querySelector("#quick-note").value = draft;
      const control = main.querySelector(`[data-action="toggle-list"][data-id="${id}"]`);
      window.scrollBy(0, control.getBoundingClientRect().top - top);
      control.focus({ preventScroll: true });
      break;
    }
    case "tasks":
      open("Da fare", scene.tasks.length ? itemList(scene.tasks.map(text => e(text))) : "<p>Nessuna attività aperta.</p>");
      break;
    case "expenses": {
      const { total, paid, due, unknown, hasUnknown } = expenseTotals();
      open("Spese", scene.expenses.length ? `<p class="total">${money(total)} registrati</p>
        <p>Pagato ${money(paid)} · Da pagare ${money(due)}${hasUnknown ? " · Pagamenti non indicati " + money(unknown) : ""}</p>` +
        itemList(scene.expenses.map(([name, cost, settled]) => `<strong>${e(name)}</strong><br>${money(cost)} · ${settled == null ? "Pagamento da indicare" : settled === cost ? "Pagato" : money(cost - settled) + " da pagare"}`)) : "<p>Nessuna spesa registrata.</p>");
      break;
    }
    case "itinerary":
      open("Itinerario", itemList(ordered([...scene.routes.map(r => ({ date: r.date, text: r.from + " → " + r.to })), ...scene.stays.map(s => ({ date: s.start, text: s.name }))], "date")
        .map(row => e([dayOf(row.date), row.text].filter(Boolean).join(" · ")))) || "");
      if (!scene.routes.length && !scene.stays.length) dialogBody.textContent = "Nessuna tappa registrata.";
      break;
    case "route": {
      const legs = ordered(scene.routes.filter(r => r.id === id), "date");
      const title = [legs[0].from, legs[0].to].filter(Boolean).join(" → ");
      open(legs.length > 1 ? "Prenotazione A/R" : title, itemList(legs.map(r =>
        `<strong>${e(r.kind)} · ${e(dayOf(r.date))}</strong><br>${e([r.departure, r.from].filter(Boolean).join(" "))} → ${e([r.arrival, r.to].filter(Boolean).join(" "))}${r.end !== r.date ? "<br>Arrivo " + e(dayOf(r.end)) : ""}${r.detail ? "<br>" + e(r.detail) : ""}`)));
      break;
    }
    case "stay": {
      const s = scene.stays.find(place => place.id === id);
      const cost = scene.expenses.find(row => row[3] === id)?.[1];
      open(s.name, itemList([s.city, [fullDay(s.start), fullDay(s.end)].filter(Boolean).join(" – "), s.board,
        cost == null ? "" : money(cost)].filter(Boolean).map(e)));
      break;
    }
    case "pin": open("Informazione importante", `<p>${e(scene.pins[id])}</p>`); break;
    case "notes": open("Appunti", scene.notes.length ? notesList() : "<p>Nessun appunto.</p>"); break;
    case "note-detail": {
      const n = scene.notes.find(value => value.id === Number(id));
      open("Appunto", `<p>${e(noteDate(n.date))}</p><p>${e(n.text).replace(/\n/g, "<br>")}</p><div class="dialog-actions">
        ${action("delete-note", "Elimina", "quiet", id)}${action("edit-note", "Modifica", "primary", id)}</div>`);
      break;
    }
    case "edit-note": {
      const n = scene.notes.find(value => value.id === Number(id));
      open("Modifica appunto", form("edit-note", `<label>Testo<textarea name="text" required>${e(n.text)}</textarea></label>`, id));
      break;
    }
    case "delete-note":
      open("Eliminare l’appunto?", `<div class="dialog-actions">${action("note-detail", "Annulla", "quiet", id)}${action("confirm-delete", "Elimina", "primary", id)}</div>`);
      break;
    case "confirm-delete":
      scene.notes = scene.notes.filter(value => value.id !== Number(id));
      dialog.close(); render(); document.querySelector("#quick-note").focus(); announce("Appunto eliminato."); break;
    case "add":
      open("Aggiungi", actionList(firstSteps, ([key, img, label]) => action(key, icon(img) + label)) + action("focus-note", icon("note") + "Scrivi un appunto"));
      break;
    case "focus-note": dialog.close(); document.querySelector("#quick-note").focus(); break;
    case "dates":
      open("Date del viaggio", form("dates", input("start", "Partenza", "date", scene.start) + input("end", "Ritorno", "date", scene.end)));
      break;
    case "new-route":
      open("Aggiungi un volo", form("new-route", input("from", "Da dove parti?", "text", "", true) +
        input("to", "Dove arrivi?", "text", "", true) + input("date", "Data", "date") +
        input("departure", "Ora di partenza", "time") + input("arrival", "Ora di arrivo", "time")));
      break;
    case "new-stay":
      open("Aggiungi un soggiorno", form("new-stay", input("name", "Nome della struttura", "text", "", true) +
        input("city", "Località") + input("start", "Arrivo", "date") + input("end", "Partenza", "date")));
      break;
    case "new-info":
      open("Aggiungi un’informazione", form("new-info", input("title", "Informazione importante", "text", "", true)));
      break;
  }
});

document.addEventListener("submit", event => {
  const formEl = event.target;
  const type = formEl.dataset.form;
  if (!type) return;
  event.preventDefault();
  const values = new FormData(formEl);
  const get = key => String(values.get(key) || "").trim();
  const alert = formEl.querySelector("[role=alert]");
  if (get("start") && get("end") && get("start") > get("end")) {
    alert.hidden = false; alert.textContent = "La seconda data deve essere uguale o successiva alla prima."; return;
  }
  if (type === "quick-note") {
    if (!get("text")) return;
    const time = new Date(Date.parse(today + "T21:00:00Z") + (noteId - 100) * 60000).toISOString().slice(0, 16);
    scene.notes.push(note(noteId++, time, get("text")));
  } else if (type === "edit-note") {
    if (!get("text")) return;
    scene.notes.find(n => n.id === Number(formEl.dataset.id)).text = get("text");
  } else if (type === "dates") {
    scene.start = get("start"); scene.end = get("end");
  } else if (type === "new-route") {
    if (!get("from") || !get("to")) return;
    scene.routes.push(flight("demo-" + noteId++, "Volo", get("date"), get("departure"), get("from"), get("arrival"), get("to")));
  } else if (type === "new-stay") {
    if (!get("name")) return;
    scene.stays.push(stay("demo-" + noteId++, get("name"), get("city"), get("start"), get("end")));
  } else if (type === "new-info") {
    if (!get("title")) return;
    scene.pins.push(get("title"));
  }
  if (dialog.open) dialog.close();
  render();
  if (type.includes("note")) document.querySelector("#quick-note").focus();
  else main.focus({ preventScroll: true });
  announce("Aggiornato per questa anteprima.");
});
render();
