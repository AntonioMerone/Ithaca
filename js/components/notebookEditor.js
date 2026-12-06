import { escape as e, formatMoney, dayDate, money, MAX_DAYS } from "../notebookModel.js";
import { addDays, dayOffset, dateLabel, dateRange, validDate } from "../calendar.js";
import { BOARDS, DIRECTIONS } from "../tripDetails.js";

const field = (label, name, value = "", type = "text", attrs = "") =>
  `<label class="field"><span>${label}</span><input name="${name}" type="${type}" value="${e(value)}" ${attrs}></label>`;
const option = (value, label, selected) => `<option value="${e(value)}" ${value === selected ? "selected" : ""}>${e(label)}</option>`;
const panel = (key, active, body) => `<div class="editor-panel" data-panel="${key}" ${active ? "" : "hidden"}>${body}</div>`;
const actions = label => `<div class="form-actions"><button class="primary" type="submit">${label}</button></div>`;
const errors = '<p class="form-error" data-error role="alert" hidden></p>';
const decimal = cents => cents == null ? "" : (cents / 100).toFixed(2).replace(/\.00$/, "");

function endpoints(leg = {}, prefix = "") {
  return `<div class="field-pair">${field("Da", prefix + "from", leg.from)}${field("A", prefix + "to", leg.to)}</div>
    <label class="field"><span>Tratta</span><select name="${prefix}direction">${option("", "Non indicata", leg.direction)}${Object.entries(DIRECTIONS).map(([key, label]) => option(key, label, leg.direction)).join("")}</select></label>`;
}

export function legEditor(leg = {}, index) {
  const prefix = "leg" + index + "-";
  return `<fieldset class="transport-leg" data-leg="${index}"><legend>Tratta aggiuntiva</legend>
    ${endpoints(leg, prefix)}
    <div class="field-pair">${field("Data partenza", prefix + "date", leg.date, "date")}${field("Ora partenza", prefix + "time", leg.time, "time")}</div>
    <div class="field-pair">${field("Data arrivo", prefix + "endDate", leg.endDate, "date")}${field("Ora arrivo", prefix + "endTime", leg.endTime, "time")}</div>
    <button class="quiet danger" type="button" data-action="remove-leg">Rimuovi tratta</button></fieldset>`;
}

export function dayOptions(trip, days) {
  const saved = new Map(days.map(day => [day.index, day]));
  const count = validDate(trip.startDate)
    ? Math.max(1, validDate(trip.endDate) ? dayOffset(trip.startDate, trip.endDate) + 1 : 1)
    : 0;
  for (let index = 0; index < Math.min(count, MAX_DAYS); index++) {
    if (!saved.has(index)) saved.set(index, { index });
  }
  return [...saved.values()].sort((a, b) => a.index - b.index).map(day => {
    const date = addDays(trip.startDate, day.index);
    return {
      value: day.id ? "day:" + day.id : "date:" + date,
      date,
      label: ["Giorno " + (day.index + 1), dateLabel(date), day.place].filter(Boolean).join(" · ")
    };
  });
}

export function itemEditor(trip, data, item = {}, defaults = {}) {
  const values = { ...defaults, ...item };
  const profile = values.profile || "normal";
  const transport = profile === "transport";
  const stay = profile === "stay";
  const date = values.date || "";
  const dayId = values.dayId || "";
  const effective = dayDate(trip, data.days.find(day => day.id === dayId)) || date;
  const groupId = values.groupId || "";
  const hasTime = Boolean(transport || stay || date || dayId || values.itinerary || values.time || values.endDate);
  const hasCost = values.cost != null || defaults.showCost || transport || stay;
  const mode = values.paid == null ? "unknown" : values.paid === values.cost ? "paid" : !values.paid ? "due" : "partial";
  const days = dayOptions(trip, data.days);
  const chips = [["task", "Checkbox", values.hasCheckbox], ["date", "Data", hasTime], ["cost", "Costo", hasCost], ["notes", "Nota", values.notes], ["group", "Categoria", false], ["profile", stay ? "Opzioni soggiorno" : "Tipo di informazione", transport]];
  return `<form data-form="item" data-id="${e(item.id)}" data-original-cost="${values.cost ?? ""}" data-original-paid="${values.paid ?? ""}" data-original-mode="${mode}">
    ${field(stay ? "Nome della struttura" : "Titolo", "title", values.title, "text", 'required placeholder="Scrivi qualcosa…" autocomplete="off"')}
    ${groupId || values.categoryId || values.categoryName ? `<p class="muted editor-category">${e(data.groups.find(group => group.id === groupId)?.name || data.categories?.find(category => category.id === values.categoryId)?.name || values.categoryName || "")}</p>` : ""}
    <div class="editor-chips" aria-label="Dettagli della voce">${chips.map(([key, label, active]) => `<button type="button" class="chip" data-action="panel" data-id="${key}" aria-expanded="${Boolean(active)}">${label}</button>`).join("")}</div>
    ${panel("task", values.hasCheckbox, `<label class="check-field"><input type="checkbox" name="hasCheckbox" ${values.hasCheckbox ? "checked" : ""}> Da completare</label>
      <label class="check-field"><input type="checkbox" name="checked" ${values.checked ? "checked" : ""}> Completata</label>`)}
    ${panel("date", hasTime, `<div class="field-pair">${field(stay ? "Dal" : transport ? "Data partenza" : "Data", "date", date, "date")}${stay ? field("Al", "endDate", values.endDate, "date") : field(transport ? "Ora partenza" : "Ora", "time", values.time, "time")}</div>
      ${days.length ? `<label class="field"><span>Giornata</span><select name="day">${option("", "Scegli una giornata", "")}${days.map(day => option(day.value, day.label, dayId ? "day:" + dayId : "")).join("")}</select></label>` : ""}
      ${stay ? "" : `<details ${transport || values.endDate || values.endTime ? "open" : ""}><summary>${transport ? "Arrivo" : "Data di fine"}</summary><div class="field-pair">${field(transport ? "Data arrivo" : "Fine", "endDate", values.endDate, "date", effective ? `min="${e(effective)}"` : "")}${field(transport ? "Ora arrivo" : "Ora di fine", "endTime", values.endTime, "time")}</div></details>`}
      <label class="check-field"><input type="checkbox" name="itinerary" ${values.itinerary ? "checked" : ""}> Mostra tra le idee se senza data</label>
      <p class="notice" data-date-warning hidden></p>`)}
    ${panel("cost", hasCost, `${field("Importo (" + e(values.currency || trip.currency) + ")", "cost", decimal(values.cost), "text", 'inputmode="decimal" placeholder="0,00"')}
      <fieldset><legend>Pagamento</legend><div class="payment-choices">${[["unknown", "Non indicato"], ["due", "Da pagare"], ["paid", "Pagato"], ["partial", "Acconto"]].map(([key, label]) => `<label><input type="radio" name="payment" value="${key}" ${mode === key ? "checked" : ""}><span>${label}</span></label>`).join("")}</div></fieldset>
      <div data-deposit ${mode === "partial" ? "" : "hidden"}>${field("Già pagato", "deposit", mode === "partial" ? decimal(values.paid) : "", "text", 'inputmode="decimal"')}</div>
      <p class="notice" data-payment-warning hidden></p>`)}
    ${panel("notes", values.notes, `<label class="field"><span>Nota</span><textarea name="notes" rows="5" placeholder="Prenotazioni, link, appunti…">${e(values.notes)}</textarea></label><button class="quiet" type="button" data-action="insert-note-checkbox">+ Checkbox nella nota</button>`)}
    ${panel("group", false, `<label class="field"><span>Categoria</span><select name="groupChoice">${option("", "Generale", groupId || values.categoryId ? "-" : "")}
      ${data.groups.map(group => option("group:" + group.id, group.name, "group:" + groupId)).join("")}
      ${(data.categories || []).filter(category => !data.groups.some(group => group.categoryId === category.id)).map(category => option("catalog:" + category.id, category.name, "catalog:" + values.categoryId)).join("")}</select></label>
      ${field("Oppure nuova categoria", "categoryName", values.categoryName)}`)}
    ${panel("profile", transport, `<label class="field"><span>Tipo di informazione</span><select name="profile">${[["normal", "Informazione generica"], ["transport", "Volo o trasporto"], ["stay", "Soggiorno"]].map(([key, label]) => option(key, label, profile)).join("")}</select></label>
      <div data-transport ${transport ? "" : "hidden"}>${endpoints(values.transport)}
        <div data-legs>${(values.transport?.legs || []).map(legEditor).join("")}</div><button class="quiet" type="button" data-action="add-leg">+ Tratta / ritorno</button></div>
      <div data-stay ${stay ? "" : "hidden"}>${stay ? `<div class="field-pair">${field("Check-in", "time", values.time, "time")}${field("Check-out", "endTime", values.endTime, "time")}</div>` : ""}
        ${field("Località", "stayLocation", values.stay?.location)}
        <label class="field"><span>Trattamento</span><select name="board">${option("", "Non indicato", values.stay?.board)}${Object.entries(BOARDS).map(([key, label]) => option(key, label, values.stay?.board)).join("")}</select></label>
        <div data-board-other ${values.stay?.board === "other" ? "" : "hidden"}>${field("Descrizione del trattamento", "boardDescription", values.stay?.description)}</div></div>`)}
    ${errors}${actions(item.id ? "Salva" : "Aggiungi")}
  </form>`;
}

export function readFields(form) {
  const values = new FormData(form);
  const get = name => String(values.get(name) || "").trim();
  const cost = money(get("cost"));
  const mode = get("payment");
  const originalPaid = form.dataset.originalPaid === "" ? null : Number(form.dataset.originalPaid);
  let paid = null;
  if (cost === null) {
    if (originalPaid > 0 && !(mode === "unknown" && form.dataset.paymentTouched)) {
      throw new Error("Per rimuovere anche il pagamento, seleziona Non indicato e salva.");
    }
    if (mode === "partial" && get("deposit")) throw new Error("Inserisci il costo prima dell’acconto.");
  } else if (mode === "due") paid = 0;
  else if (mode === "paid") {
    paid = form.dataset.originalMode === "paid" && !form.dataset.paymentTouched ? originalPaid : cost;
  } else if (mode === "partial") {
    paid = money(get("deposit"));
    if (paid === null || paid <= 0 || paid >= cost) throw new Error("L’acconto deve essere maggiore di zero e inferiore al costo.");
  }
  const hasCheckbox = values.has("hasCheckbox");
  const day = get("day");
  const category = get("groupChoice");
  const profile = get("profile") || "normal";
  const legs = [...(form.querySelectorAll?.("[data-leg]") || [])].map(element => {
    const prefix = "leg" + element.dataset.leg + "-";
    return Object.fromEntries(["from", "to", "direction", "date", "time", "endDate", "endTime"].map(key => [key, get(prefix + key)]));
  }).filter(leg => Object.values(leg).some(Boolean));
  return {
    title: get("title"), notes: String(values.get("notes") || ""),
    groupId: category.startsWith("group:") ? category.slice(6) : null,
    categoryId: !get("categoryName") && category.startsWith("catalog:") ? category.slice(8) : null,
    categoryName: get("categoryName"), profile,
    ...(profile === "transport" ? { transport: { from: get("from"), to: get("to"), direction: get("direction"), legs } } : {}),
    ...(profile === "stay" ? { stay: { board: get("board"), description: get("boardDescription"), location: get("stayLocation") } } : {}),
    hasCheckbox, checked: hasCheckbox && values.has("checked"),
    date: day.startsWith("date:") ? day.slice(5) : get("date"), dayId: day.startsWith("day:") ? day.slice(4) : null,
    time: get("time"), endDate: get("endDate"), endTime: get("endTime"), itinerary: values.has("itinerary"),
    cost, paid
  };
}

export function updateEditor(form, target, trip, data) {
  const fields = form.elements;
  if (target.name === "date" && fields.day) fields.day.value = "";
  if (target.name === "day" && target.value) fields.date.value = "";
  if (target.name === "payment") form.dataset.paymentTouched = "true";
  form.querySelector("[data-transport]").hidden = fields.profile.value !== "transport";
  form.querySelector("[data-stay]").hidden = fields.profile.value !== "stay";
  form.querySelector("[data-board-other]").hidden = fields.board.value !== "other";
  if (target.name === "checked" && target.checked) fields.hasCheckbox.checked = true;
  if (target.name === "hasCheckbox" && !target.checked) fields.checked.checked = false;
  form.querySelector("[data-deposit]").hidden = fields.payment.value !== "partial";
  const day = fields.day?.value || "";
  const date = day.startsWith("date:") ? day.slice(5) :
    dayDate(trip, data.days.find(value => value.id === day.slice(4))) || fields.date.value;
  fields.endDate.min = date;
  const outside = [date, fields.endDate.value].some(value => validDate(value) && (
    validDate(trip.startDate) && value < trip.startDate || validDate(trip.endDate) && value > trip.endDate
  ));
  const warning = form.querySelector("[data-date-warning]");
  warning.textContent = "La voce rimarrà visibile fuori dalle date del viaggio.";
  warning.hidden = !outside;
  const paymentWarning = form.querySelector("[data-payment-warning]");
  let cost;
  try { cost = money(fields.cost.value); } catch { /* reported on save */ }
  const recorded = Number(form.dataset.originalPaid);
  const mode = fields.payment.value;
  let message = "";
  if (recorded > 0 && (mode === "unknown" || mode === "due")) {
    message = "Salvando, rimuoverai l’importo già registrato come pagato.";
  } else if (form.dataset.originalMode === "paid" && mode === "paid" && cost != null &&
    cost !== Number(form.dataset.originalCost) && !form.dataset.paymentTouched) {
    message = "I soldi già pagati restano registrati. Riseleziona Pagato per aggiornare anche il pagamento.";
  }
  paymentWarning.hidden = !message;
  paymentWarning.textContent = message;
}

export function noteMarkup(notes, id, scope = "item") {
  const linkify = text => text.split(/(https?:\/\/[^\s<>"']+)/gi).map((part, index) =>
    index % 2 ? `<a href="${e(part)}" target="_blank" rel="noopener noreferrer">${e(part)}</a>` : e(part)).join("");
  return notes.split("\n").map((line, index) => {
    const task = line.match(/^\s*[-*] \[([ xX])\]\s+(.*)$/);
    if (task) return `<div class="note-task"><label><input type="checkbox" data-action="note-tick" data-scope="${scope}" data-id="${e(id)}" data-line="${index}" data-content="${e(line)}" aria-label="${e(task[2])}" ${task[1] !== " " ? "checked" : ""} ${scope === "preview" ? "disabled" : ""}></label><span>${linkify(task[2])}</span></div>`;
    return `<div>${linkify(line) || "<br>"}</div>`;
  }).join("");
}

export function readItem(item, trip, data, logistics = "") {
  const day = data.days.find(day => day.id === item.dayId);
  const timing = logistics ? "" : [dateRange(dayDate(trip, day) || item.date, item.endDate) || (day ? "Giorno " + (day.index + 1) : ""), item.time].filter(Boolean).join(" · ");
  const currency = item.currency || trip.currency;
  const pay = item.cost === null ? "" : [formatMoney(item.cost, currency),
    item.paid === null ? "Pagamento non indicato" : item.paid === item.cost ? "Pagato" : formatMoney(item.cost - item.paid, currency) + " da pagare"].join(" · ");
  const group = data.groups.find(group => group.id === item.groupId)?.name;
  const attributes = `data-id="${e(item.id)}"`;
  return `<div class="record-read">
    ${group || timing || pay ? `<p class="record-meta">${[group, timing, pay].filter(Boolean).map(e).join(" · ")}</p>` : ""}
    ${logistics ? `<div class="record-logistics">${logistics}</div>` : ""}
    ${item.notes ? `<div class="note-copy">${noteMarkup(item.notes, item.id)}</div>` : ""}
    ${item.legacy ? `<details class="historical"><summary>Dati originali</summary><pre>${e(JSON.stringify(item.legacy.values, null, 2))}</pre></details>` : ""}
    <div class="form-actions read-actions">
      ${item.profile === "transport" || item.profile === "stay" ? "" : `<button class="quiet" type="button" data-action="pin-item" ${attributes}>${item.pinned ? "Rimuovi dalle informazioni importanti" : "Segna come importante"}</button>`}
      <button class="quiet danger" type="button" data-action="delete-item" ${attributes}>Elimina</button>
      ${item.paid !== item.cost && item.cost > 0 ? `<button class="quiet" type="button" data-action="mark-paid" ${attributes}>Segna pagato</button>` : ""}
      <button class="primary" type="button" data-action="edit-item" ${attributes}>Modifica</button>
    </div>
  </div>`;
}

export function tripEditor(trip = {}) {
  return `<form data-form="trip" data-id="${e(trip.id)}">
    ${field("Nome del viaggio", "name", trip.name, "text", 'required placeholder="Es. Giappone 2027"')}
    <div class="field-pair">${field("Inizio", "startDate", trip.startDate, "date")}${field("Fine", "endDate", trip.endDate, "date", trip.startDate ? `min="${e(trip.startDate)}"` : "")}</div>
    ${field("Valuta", "currency", trip.currency || "EUR", "text", 'required maxlength="3" autocapitalize="characters"')}
    ${trip.id ? `<button class="quiet danger" type="button" data-action="delete-trip" data-id="${e(trip.id)}">Elimina viaggio</button>` : ""}
    ${errors}${actions(trip.id ? "Salva" : "Crea viaggio")}
  </form>`;
}

export function nameEditor(type, value, attrs, label) {
  return `<form data-form="${type}" ${attrs}>${field(label, "name", value, "text", type === "group" ? "required" : "")}${errors}${actions("Salva")}</form>`;
}
