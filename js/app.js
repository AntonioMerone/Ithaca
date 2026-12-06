import { openModal, closeModal } from "./components/modal.js";
import { showToast } from "./components/toast.js";
import { itemEditor, readFields, updateEditor, readItem, tripEditor, nameEditor, legEditor } from "./components/notebookEditor.js";
import { addMenu, categoryChoices, catalogMenu } from "./components/addMenu.js";
import { renderNotebook, notebookResults, inlineInsertion, renderItinerary, renderExpenses } from "./views/notebookViews.js";
import { coverPreview, renderTripCreation, renderTripCustomization, renderTripsHome, updateTripCreation } from "./views/tripsHome.js";
import { compressTripPhoto, tripCover } from "./tripCover.js";
import { icon } from "./components/icons.js";
import { renderOverview, overviewTimeKey, journalEditor, journalRow, journalDetail, logisticsMarkup } from "./views/tripOverview.js";
import { getData, saveTrip, saveTripCover, removeTrip, saveGroup, removeGroup, moveGroup, saveItem, toggleItem, removeItem, saveDay, moveDay, backupPayload, decodeBackup, importBackup, saveCatalogCategory, archiveCategory, saveGroupNotes, saveJournal, removeJournal, STORAGE_KEY, BACKUP_KEY } from "./notebookStore.js";
import { escape as e, tripData, MAX_DAYS } from "./notebookModel.js";
import { dateLabel, dayOffset, todayKey, validDate } from "./calendar.js";
import { recentNotes } from "./tripDetails.js";

const app = document.querySelector("#app");
const homeBack = document.querySelector("#home-back");
const settings = document.querySelector("#settings");
const states = new Map();
const scrollPositions = new Map();
const pages = { overview: "Riepilogo", notebook: "Note", itinerary: "Itinerario", expenses: "Spese" };
let renderedRoute;
let resetScroll = false;
let trip;
let page;
let state;
let pendingBackup;
let addDefaults = {};
let journalList = false;
let pastExpanded = false;
let homeDay;
let renderedOverviewTime;
let overviewTimer;
const tripDraft = { name: "", startDate: "", endDate: "" };
const coverDrafts = new WeakMap();
const composing = new WeakSet();

function preference(key, value) {
  try {
    if (value !== undefined) localStorage.setItem("ithaca:ui:" + key, JSON.stringify(value));
    else return JSON.parse(localStorage.getItem("ithaca:ui:" + key));
  } catch { return null; }
}

function stateFor(tripId) {
  if (!states.has(tripId)) {
    const saved = preference("closed:" + tripId);
    states.set(tripId, { filter: "all", query: "", kinds: new Map(), drafts: new Map(), overviewExpanded: new Set(), closed: new Set(Array.isArray(saved) ? saved : []) });
  }
  return states.get(tripId);
}

function decode(value) {
  try { return decodeURIComponent(value || ""); } catch { return ""; }
}

function route() {
  const data = getData();
  const [, section, rawId, view, subview, groupId] = location.hash.split("/");
  if (section === "new-trip") return { page: "create-trip" };
  if (section !== "trip") return {};
  const legacyView = view === "timeline" ? "itinerary" : view === "budget" ? "expenses" : view ? "notebook" : "overview";
  const page = Object.hasOwn(pages, view) ? view : legacyView;
  const trip = data.trips.find(value => value.id === decode(rawId));
  if (trip && view && view !== page) history.replaceState(history.state, "", tripUrl(trip.id, page));
  const group = page === "notebook" && subview === "category" ? decode(groupId) : undefined;
  if (trip && group && !data.groups.some(value => value.id === group && value.tripId === trip.id)) {
    history.replaceState(history.state, "", tripUrl(trip.id, "notebook"));
    return { trip, page };
  }
  return { trip, page, group, due: page === "expenses" && subview === "due" };
}

function tripUrl(id, view = "overview") {
  return "#/trip/" + encodeURIComponent(id) + (view === "overview" ? "" : "/" + view);
}

function render({ navigate = false } = {}) {
  if (navigate && renderedRoute !== undefined) scrollPositions.set(renderedRoute, window.scrollY);
  const focus = document.activeElement;
  const caret = focus?.id === "quick-journal" || focus?.closest('[data-form="inline"]') && focus.name === "title"
    ? [focus.selectionStart, focus.selectionEnd] : null;
  const routeState = route();
  trip = routeState.trip;
  page = routeState.page;
  document.body.classList.toggle("trip-overview-page", Boolean(trip) && page === "overview");
  clearTimeout(overviewTimer);
  const creating = page === "create-trip";
  homeBack.hidden = !trip && !creating;
  homeBack.innerHTML = icon("back", 17) + '<span>I miei viaggi</span>';
  document.body.classList.toggle("inside-trip", Boolean(trip));
  document.body.classList.toggle("home-phase", !trip);
  document.body.classList.toggle("creating-trip", creating);
  settings.hidden = creating;
  settings.dataset.action = trip ? "edit-trip" : "settings";
  settings.dataset.id = trip?.id || "";
  settings.setAttribute("aria-label", trip ? "Impostazioni viaggio" : "Impostazioni");
  settings.innerHTML = icon("settings") + (trip ? "<span>Impostazioni viaggio</span>" : "");
  if (creating) {
    app.innerHTML = renderTripCreation(tripDraft);
    updateTripCreation(app.querySelector("form"), tripDraft);
  } else if (!trip) {
    homeDay = todayKey();
    app.innerHTML = renderTripsHome(getData(), homeDay, pastExpanded);
  } else {
    state = stateFor(trip.id);
    state.base = tripUrl(trip.id);
    state.group = routeState.group;
    const data = tripData(getData(), trip.id);
    const now = new Date();
    if (page === "overview") {
      renderedOverviewTime = overviewTimeKey(trip, data, now);
      scheduleOverviewClock();
    }
    const markup = page === "itinerary" ? renderItinerary(trip, data) :
      page === "expenses" ? renderExpenses(trip, data, state.expenses, routeState.due, state.base) :
      page === "notebook" ? renderNotebook(trip, data, state) : renderOverview(trip, data, state.base, state.journalDraft, state.overviewExpanded, now);
    app.innerHTML = markup + '<nav class="tabs" aria-label="Viste del viaggio">' +
      Object.entries(pages).map(([key, title]) => (key === "itinerary" ?
        '<button class="fab" type="button" aria-label="Aggiungi informazione" aria-haspopup="dialog" data-action="new-item">' + icon("plus", 24) + '</button>' : "") +
        '<a href="' + e(tripUrl(trip.id, key)) + '"' + (page === key ? ' aria-current="page"' : '') + '>' +
        icon(key === "notebook" ? "notes" : key) + '<span>' + title + '</span></a>').join("") + '</nav>';
  }
  renderedRoute = location.hash || "#/home";
  if (navigate) {
    window.scrollTo(0, resetScroll ? 0 : scrollPositions.get(renderedRoute) || 0);
    resetScroll = false;
    app.focus({ preventScroll: true });
  } else if (focus?.id) {
    const replacement = document.getElementById(focus.id);
    replacement?.focus({ preventScroll: true });
    if (caret && replacement?.setSelectionRange) replacement.setSelectionRange(...caret);
  } else if (focus?.dataset.action) {
    [...app.querySelectorAll("[data-action]")].find(element =>
      Object.entries(focus.dataset).every(([key, value]) => element.dataset[key] === value)
    )?.focus({ preventScroll: true });
  }
}

function safeRender(options) {
  try { render(options); } catch (error) {
    app.innerHTML = '<div class="blank"><h1>Archivio non disponibile</h1><p>' + e(error.message) + '</p><button class="quiet" data-action="recovery">Scarica dati originali</button><button class="quiet" data-action="backup">Gestisci backup</button></div>';
  }
}

function itemById(id) {
  return getData().items.find(item => item.tripId === trip?.id && item.id === id);
}

function detail(item) {
  if (!item) throw new Error("Informazione non disponibile.");
  const data = tripData(getData(), trip.id);
  openModal({ title: item.title, content: readItem(item, trip, data, logisticsMarkup(item, trip, data, true)) });
}

function editItem(item, defaults) {
  openModal({
    title: item ? "Modifica informazione" : defaults?.profile === "stay" ? "Nuovo soggiorno" : defaults?.profile === "transport" ? "Nuovo trasporto" : "Aggiungi al viaggio",
    content: itemEditor(trip, tripData(getData(), trip.id), item, defaults),
    confirmOnDirty: true, focus: '[name="title"]'
  });
  const form = document.querySelector('[data-form="item"]');
  updateEditor(form, form.elements.title, trip, tripData(getData(), trip.id));
}

function openAddMenu() {
  addDefaults = { showCost: page === "expenses", itinerary: page === "itinerary" };
  if (page === "notebook" && state.group) addDefaults.groupId = state.group;
  if (page === "expenses" && getData().groups.some(group => group.tripId === trip.id && group.id === state.expenses)) addDefaults.groupId = state.expenses;
  if (page === "itinerary") {
    const current = [...app.querySelectorAll(".day")].find(day => {
      const rect = day.getBoundingClientRect();
      return rect.bottom > 72 && rect.top < innerHeight - 80;
    });
    const context = current?.querySelector('[data-action="add-day-item"]')?.dataset;
    if (context?.day) addDefaults.dayId = context.day;
    else if (context?.date) addDefaults.date = context.date;
  }
  openModal({ title: "Cosa vuoi aggiungere?", content: addMenu(tripData(getData(), trip.id), addDefaults.groupId) });
}

function journalsDialog() {
  journalList = true;
  const notes = recentNotes(tripData(getData(), trip.id).journals);
  openModal({ title: "Appunti del viaggio", confirmOnDirty: true, content: journalEditor("", "", true) + notes.map(note => journalRow(note, true)).join("") });
}

function journalById(id) {
  const note = getData().journals.find(note => note.id === id && note.tripId === trip.id);
  if (!note) throw new Error("Appunto non disponibile.");
  return note;
}

function catalogDialog() {
  openModal({ title: "Catalogo categorie", content: catalogMenu(tripData(getData(), trip.id).categories) });
}

function settingsDialog() {
  openModal({ title: "Impostazioni", content:
    '<div class="dialog-buttons"><button class="primary" data-action="backup">Backup JSON</button></div><p class="muted">Ithaca 3.2.0</p>' });
}

function editTrip(value) {
  openModal({ title: value ? "Modifica viaggio" : "Nuovo viaggio", content: tripEditor(value), confirmOnDirty: true, focus: '[name="name"]' });
}

function customizeTrip(id, trigger) {
  const value = getData().trips.find(record => record.id === id);
  if (!value) return;
  trigger.closest("details").open = false;
  trigger.closest("details").querySelector("summary").focus();
  openModal({ title: "Personalizza viaggio", content: renderTripCustomization(value), confirmOnDirty: true });
  const form = document.querySelector('[data-form="trip-cover"]');
  coverDrafts.set(form, { trip: value, photo: tripCover(value).photo });
}

function updateCoverPreview(form) {
  const draft = coverDrafts.get(form);
  form.querySelector("[data-cover-preview]").innerHTML = coverPreview({
    ...draft.trip, cover: { color: form.elements.color.value, photo: draft.photo }
  });
  form.querySelector('[data-action="remove-trip-photo"]').hidden = !draft.photo;
}

function setDraftPhoto(form, photo, status) {
  coverDrafts.get(form).photo = photo;
  form.elements.photoRevision.value = photo === tripCover(coverDrafts.get(form).trip).photo ? "0" : "1";
  form.querySelector("#cover-photo-status").textContent = status;
  updateCoverPreview(form);
}

async function prepareTripPhoto(form, file) {
  const draft = coverDrafts.get(form);
  const attempt = Symbol();
  draft.attempt = attempt;
  const submit = form.querySelector('[type="submit"]');
  const error = form.querySelector("[data-error]");
  const status = form.querySelector("#cover-photo-status");
  const before = draft.status ?? status.textContent;
  draft.status = before;
  error.hidden = true;
  status.textContent = "Preparazione della foto…";
  submit.disabled = true;
  form.querySelector('[data-action="remove-trip-photo"]').disabled = true;
  try {
    const result = await compressTripPhoto(file);
    if (!form.isConnected || draft.attempt !== attempt) return;
    const size = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 1 }).format(result.bytes / 1024);
    setDraftPhoto(form, result.photo, result.width + " × " + result.height + " px · " + size + " KiB");
  } catch (errorValue) {
    if (!form.isConnected || draft.attempt !== attempt) return;
    status.textContent = before;
    error.textContent = errorValue.message || "Non è stato possibile preparare la foto.";
    error.hidden = false;
  } finally {
    if (form.isConnected && draft.attempt === attempt) {
      draft.status = null;
      submit.disabled = false;
      form.querySelector('[data-action="remove-trip-photo"]').disabled = false;
    }
  }
}

function confirm(title, message, action, id, label = "Elimina") {
  openModal({ title, content: '<p class="muted">' + e(message) + '</p><div class="dialog-buttons"><button class="quiet" data-action="close-modal">Annulla</button>' +
    '<button class="primary danger-fill" data-action="' + action + '" data-id="' + e(id) + '">' + label + '</button></div>' });
}

function reveal(selector, focusSelector) {
  requestAnimationFrame(() => {
    const node = app.querySelector(selector);
    if (!node) return;
    const rect = node.getBoundingClientRect();
    if (rect.top < 70 || rect.bottom > innerHeight - 130) node.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    node.classList.add("just-added");
    node.querySelector(focusSelector || "button")?.focus({ preventScroll: true });
    setTimeout(() => node.classList.remove("just-added"), 1000);
  });
}

function download(raw, name) {
  const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const refresh = () => safeRender();
const saved = message => {
  closeModal({ force: true });
  refresh();
  showToast(message);
};

document.addEventListener("click", event => {
  const payment = event.target.closest('input[type="radio"][name="payment"]');
  if (payment?.form?.dataset.form === "item") {
    updateEditor(payment.form, payment, trip, tripData(getData(), trip.id));
    return;
  }
  const target = event.target.closest("[data-action]");
  if (!target || target.matches("input")) return;
  const { action, id, offset, date, index, day } = target.dataset;
  try {
    switch (action) {
      case "settings": settingsDialog(); break;
      case "new-trip": location.hash = "#/new-trip"; break;
      case "customize-trip": customizeTrip(id, target); break;
      case "remove-trip-photo":
        setDraftPhoto(target.form, "", "Foto rimossa dall’anteprima.");
        target.form.querySelector("[data-error]").hidden = true;
        target.form.elements.photo.focus();
        break;
      case "edit-trip": editTrip(getData().trips.find(trip => trip.id === id)); break;
      case "delete-trip": confirm("Eliminare il viaggio?", "Verranno eliminate tutte le sue voci e giornate. Puoi prima esportare un backup.", "confirm-trip", id); break;
      case "confirm-trip": {
        removeTrip(id);
        if (trip?.id === id) closeModal({ force: true, navigateTo: "#/home" });
        else saved("Viaggio eliminato.");
        showToast("Viaggio eliminato.");
        break;
      }
      case "new-item": openAddMenu(); break;
      case "todo-shortcut":
        state.filter = "todo";
        state.query = "";
        resetScroll = true;
        break;
      case "expense-shortcut":
        state.expenses = "";
        resetScroll = true;
        break;
      case "toggle-overview-list": {
        const expanded = target.getAttribute("aria-expanded") !== "true";
        if (expanded) state.overviewExpanded.add(id);
        else state.overviewExpanded.delete(id);
        const list = document.getElementById(target.getAttribute("aria-controls"));
        list.querySelectorAll("[data-overview-extra]").forEach(row => { row.hidden = !expanded; });
        target.setAttribute("aria-expanded", expanded);
        target.firstElementChild.textContent = expanded ? target.dataset.less : target.dataset.more;
        break;
      }
      case "new-logistics":
        editItem(undefined, { profile: id });
        break;
      case "open-category": {
        state.filter = "all";
        state.query = "";
        if (target.hash === location.hash) {
          event.preventDefault();
          refresh();
        }
        if (target.dataset.notes) {
          const jump = () => {
            const notes = app.querySelector("#category-notes");
            notes?.scrollIntoView({ block: "nearest" });
            notes?.querySelector("button")?.focus({ preventScroll: true });
          };
          if (target.hash === location.hash) jump();
          else window.addEventListener("hashchange", jump, { once: true });
        }
        break;
      }
      case "expense-filter":
        state.expenses = id;
        refresh(); break;
      case "add-choice": {
        const defaults = { ...addDefaults };
        if (id.startsWith("group:")) defaults.groupId = id.slice(6);
        else if (id.startsWith("catalog:")) Object.assign(defaults, { groupId: null, categoryId: id.slice(8) });
        else if (id.startsWith("name:")) Object.assign(defaults, { groupId: null, categoryName: id.slice(5) });
        else defaults.profile = id;
        editItem(undefined, defaults);
        break;
      }
      case "add-leg": {
        const form = target.form;
        const index = Math.max(-1, ...[...form.querySelectorAll("[data-leg]")].map(node => Number(node.dataset.leg))) + 1;
        form.querySelector("[data-legs]").insertAdjacentHTML("beforeend", legEditor({ direction: index ? "" : "return" }, index));
        form.elements["leg" + index + "-from"].focus();
        break;
      }
      case "remove-leg": target.closest("[data-leg]").remove(); break;
      case "new-journal":
        journalList = false;
        openModal({ title: "Nuovo appunto", content: journalEditor(), confirmOnDirty: true, focus: '[name="text"]' });
        break;
      case "all-journals": journalsDialog(); break;
      case "read-journal":
        journalList = Boolean(target.closest('#modal-root [data-journal]'));
        openModal({ title: "Appunto del viaggio", content: journalDetail(journalById(id)) +
          (journalList ? '<button class="quiet" type="button" data-action="all-journals">← Tutti gli appunti</button>' : "") });
        break;
      case "edit-journal":
        openModal({ title: "Modifica appunto", content: journalEditor(journalById(id).text, id, journalList), confirmOnDirty: true, focus: '[name="text"]' });
        break;
      case "delete-journal": confirm("Eliminare l’appunto?", "Gli altri appunti resteranno disponibili.", "confirm-journal", id); break;
      case "confirm-journal":
        removeJournal(trip.id, id);
        if (journalList) { refresh(); journalsDialog(); }
        else saved("Appunto eliminato.");
        break;
      case "pin-item": {
        const item = itemById(id);
        const updated = saveItem(trip.id, { pinned: !item.pinned }, id);
        refresh();
        detail(updated);
        showToast(updated.pinned ? "Informazione segnata come importante." : "Informazione rimossa dalle importanti.");
        break;
      }
      case "new-idea": editItem(undefined, { itinerary: true }); break;
      case "add-day-item": editItem(undefined, { dayId: day || null, date: day ? "" : date, itinerary: true }); break;
      case "read-item": detail(itemById(id)); break;
      case "edit-item": {
        const item = itemById(id);
        if (!item) throw new Error("Informazione non disponibile.");
        editItem(item); break;
      }
      case "mark-paid": {
        const item = itemById(id);
        saveItem(trip.id, { paid: item.cost }, id);
        saved("Pagamento registrato."); break;
      }
      case "delete-item": confirm("Eliminare l’informazione?", itemById(id)?.title || "", "confirm-item", id); break;
      case "confirm-item": removeItem(trip.id, id); saved("Informazione eliminata."); break;
      case "filter":
        state.filter = id;
        refresh(); break;
      case "collapse": {
        if (state.closed.has(id)) state.closed.delete(id);
        else state.closed.add(id);
        preference("closed:" + trip.id, [...state.closed]);
        const header = target.closest(".group-header");
        header.nextElementSibling.hidden = state.closed.has(id);
        target.setAttribute("aria-expanded", String(!state.closed.has(id)));
        target.querySelector(".chevron").textContent = state.closed.has(id) ? "›" : "⌄";
        break;
      }
      case "new-group":
      case "rename-group": {
        const group = tripData(getData(), trip.id).groups.find(group => group.id === id);
        openModal({ title: group ? "Rinomina categoria" : "Nuova categoria", content: nameEditor("group", group?.name, 'data-id="' + e(group?.id) + '"', "Nome della categoria"), confirmOnDirty: true, focus: '[name="name"]' });
        break;
      }
      case "catalog": catalogDialog(); break;
      case "rename-catalog": {
        const category = getData().categories.find(category => category.id === id);
        openModal({ title: category ? "Rinomina nel catalogo" : "Nuova categoria", content: nameEditor("catalog", category?.name, 'data-id="' + e(category?.id) + '"', "Nome della categoria"), confirmOnDirty: true, focus: '[name="name"]' });
        break;
      }
      case "archive-catalog": confirm("Rimuovere dal catalogo?", "Le pagine e le voci nei viaggi restano disponibili.", "confirm-catalog", id, "Rimuovi"); break;
      case "confirm-catalog": archiveCategory(id); refresh(); catalogDialog(); break;
      case "edit-group-notes": {
        const group = tripData(getData(), trip.id).groups.find(group => group.id === id);
        openModal({ title: "Note · " + group.name, confirmOnDirty: true, focus: '[name="notes"]',
          content: `<form data-form="group-notes" data-id="${e(id)}"><label class="field"><span>Nota</span><textarea rows="6" name="notes">${e(group.notes)}</textarea></label><p class="form-error" data-error role="alert" hidden></p><div class="form-actions"><button class="primary" type="submit">Salva</button></div></form>` });
        break;
      }
      case "move-group": moveGroup(trip.id, id, Number(offset)); refresh(); reveal('[data-group-section="' + CSS.escape(id) + '"]'); break;
      case "delete-group": confirm("Rimuovere la categoria dal viaggio?", "Le voci andranno in Generale e le eventuali note resteranno come voce.", "confirm-group", id, "Rimuovi"); break;
      case "confirm-group": removeGroup(trip.id, id); saved("Categoria rimossa dal viaggio."); break;
      case "new-day":
      case "edit-day": {
        const data = tripData(getData(), trip.id);
        const current = data.days.find(record => record.id === day);
        const span = validDate(trip.startDate) && validDate(trip.endDate) ? dayOffset(trip.startDate, trip.endDate) : 0;
        const next = action === "new-day" ? Math.max(-1, validDate(trip.startDate) ? span : -1, ...data.days.map(day => day.index)) + 1 : Number(index);
        if (next >= MAX_DAYS) throw new Error("Puoi organizzare fino a 366 giornate numerate. Aggiungi le altre voci con una data.");
        const dateText = dateLabel(date, true);
        let markup = nameEditor("day", current?.place, 'data-index="' + next + '"', "Luogo (facoltativo)");
        if (current && !validDate(trip.startDate)) {
          markup += '<div class="dialog-buttons">' + [-1, 1].filter(value => next + value >= 0 && next + value < MAX_DAYS)
            .map(value => '<button class="quiet" data-action="move-day" data-id="' + e(current.id) + '" data-offset="' + value + '">' + (value < 0 ? "Sposta prima" : "Sposta dopo") + '</button>').join("") + '</div>';
        }
        openModal({ title: "Giorno " + (next + 1) + (dateText ? " · " + dateText : ""), content: markup, confirmOnDirty: true, focus: '[name="name"]' });
        break;
      }
      case "move-day": moveDay(trip.id, id, Number(offset)); saved("Giornata spostata."); reveal('[data-day-section="' + CSS.escape(id) + '"]'); break;
      case "jump-today": reveal("#today"); break;
      case "panel": {
        const form = target.form;
        const panel = form.querySelector('[data-panel="' + id + '"]');
        panel.hidden = !panel.hidden;
        target.setAttribute("aria-expanded", String(!panel.hidden));
        if (id === "task" && !panel.hidden && !form.dataset.id && !form.dataset.taskSeen && !form.elements.hasCheckbox.checked) {
          form.elements.hasCheckbox.checked = true;
        }
        if (id === "task") form.dataset.taskSeen = "true";
        break;
      }
      case "insert-note-checkbox": {
        const notes = target.form.elements.notes;
        const start = notes.selectionStart;
        const prefix = start > 0 && notes.value[start - 1] !== "\n" ? "\n" : "";
        notes.setRangeText(prefix + "- [ ] ", start, start, "end");
        notes.focus();
        break;
      }
      case "import-from-home":
      case "backup": openModal({ title: "Backup JSON", content: '<div class="dialog-buttons"><button class="primary" data-action="export">Esporta</button><button class="quiet" data-action="pick-backup">Importa</button></div><p class="muted">Il backup contiene tutti i viaggi salvati su questo dispositivo.</p><input id="import-file" type="file" accept=".json,application/json" hidden>' +
        (localStorage.getItem(BACKUP_KEY) || localStorage.getItem("ithaca:data:before-import:v3") ? '<button class="quiet" data-action="export-previous">Esporta archivio prima dell’ultimo ripristino</button>' : "") +
        (localStorage.getItem("ithaca:data:v3") ? '<button class="quiet" data-action="export-v3">Esporta archivio precedente a 3.1</button>' : "") });
        if (action === "import-from-home") document.querySelector("#import-file").click();
        break;
      case "export": download(JSON.stringify(backupPayload(), null, 2), "ithaca-backup-" + new Date().toISOString().slice(0, 10) + ".json"); showToast("Backup esportato."); break;
      case "pick-backup": document.querySelector("#import-file").click(); break;
      case "export-previous": {
        const data = JSON.parse(localStorage.getItem(BACKUP_KEY) || localStorage.getItem("ithaca:data:before-import:v3"));
        download(JSON.stringify({ app: "Ithaca", version: data.schemaVersion, data }, null, 2), "ithaca-prima-del-ripristino.json");
        break;
      }
      case "export-v3":
        download(JSON.stringify({ app: "Ithaca", version: 3, data: JSON.parse(localStorage.getItem("ithaca:data:v3")) }), "ithaca-prima-di-3-1.json");
        break;
      case "confirm-import":
        if (!pendingBackup) return;
        importBackup(pendingBackup);
        pendingBackup = null;
        states.clear();
        pastExpanded = false;
        scrollPositions.clear();
        resetScroll = true;
        closeModal({ force: true, navigateTo: "#/home" });
        refresh();
        showToast("Backup ripristinato.");
        break;
      case "recovery": {
        const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("ithaca:data:v3") || localStorage.getItem("ithaca:data") || localStorage.getItem("odysseus:data");
        if (raw) download(raw, "ithaca-archivio-originale.json");
        break;
      }
    }
  } catch (error) { showToast(error.message, 5000); }
});

function handleInput(event) {
  const target = event.target;
  const form = target.form;
  if (form?.dataset.form === "create-trip") updateTripCreation(form, tripDraft);
  if (form?.dataset.form === "trip-cover" && target.name === "color") updateCoverPreview(form);
  if (target.id === "choose-category") {
    document.querySelector("#category-choices").innerHTML = categoryChoices(tripData(getData(), trip.id), target.value, addDefaults.groupId);
  }
  if (form?.dataset.form === "journal" && !form.closest("#modal-root")) state.journalDraft = target.value;
  if (form?.dataset.form === "inline") {
    if (target.name === "title") state.drafts.set(form.dataset.group, target.value);
    if (target.name === "kind") state.kinds.set(form.dataset.group, target.value);
  }
  if (target.id === "notebook-search") {
    state.query = target.value;
    app.querySelector("#notebook-filters").hidden = Boolean(state.query.trim());
    app.querySelector("#notebook-results").innerHTML = notebookResults(trip, tripData(getData(), trip.id), state);
  }
  if (form?.dataset.form === "item") updateEditor(form, target, trip, tripData(getData(), trip.id));
  if (form?.dataset.form === "trip" && target.name === "startDate") form.elements.endDate.min = target.value;
  if (form?.dataset.form === "day") {
    document.querySelectorAll('#modal-root [data-action="move-day"]').forEach(button => {
      button.disabled = target.value !== target.defaultValue;
    });
  }
}
document.addEventListener("input", handleInput);
document.addEventListener("compositionstart", event => composing.add(event.target));
document.addEventListener("compositionend", event => composing.delete(event.target));
document.addEventListener("keydown", event => {
  if (event.key === "Enter" && event.target.form?.dataset.form === "inline" &&
    (event.isComposing || event.keyCode === 229 || composing.has(event.target))) event.preventDefault();
});

document.addEventListener("change", async event => {
  const target = event.target;
  try {
    if (target.name === "photo" && target.form?.dataset.form === "trip-cover" && target.files[0]) {
      const file = target.files[0];
      target.value = "";
      await prepareTripPhoto(target.form, file);
    }
    if (target.dataset.action === "toggle-item") {
      toggleItem(trip.id, target.dataset.id);
      refresh();
    }
    if (target.dataset.action === "note-tick") {
      const { id, scope } = target.dataset;
      const value = scope === "journal" ? journalById(id).text : scope === "group" ?
        tripData(getData(), trip.id).groups.find(group => group.id === id).notes : itemById(id).notes;
      const lines = value.split("\n");
      const index = Number(target.dataset.line);
      if (lines[index] !== target.dataset.content) throw new Error("La nota è cambiata. Riaprila per aggiornare la casella.");
      lines[index] = lines[index].replace(/^(\s*[-*] \[)[ xX](\])/, "$1" + (target.checked ? "x" : " ") + "$2");
      if (scope === "journal") saveJournal(trip.id, lines.join("\n"), id);
      else if (scope === "group") saveGroupNotes(trip.id, id, lines.join("\n"));
      else saveItem(trip.id, { notes: lines.join("\n") }, id);
      target.dataset.content = lines[index];
      for (const match of document.querySelectorAll('[data-action="note-tick"]')) {
        if (match !== target && match.dataset.id === id && match.dataset.scope === scope && match.dataset.line === target.dataset.line) {
          match.checked = target.checked;
          match.dataset.content = target.dataset.content;
        }
      }
    }
    if (target.id === "import-file" && target.files[0]) {
      const file = target.files[0];
      target.value = "";
      const candidate = decodeBackup(await file.text());
      if (!target.isConnected) return;
      pendingBackup = candidate;
      confirm("Ripristinare il backup?", "Importa " + pendingBackup.trips.length + " viaggi dal file. Ithaca conserva una copia locale dell’archivio attuale prima di sostituirlo.", "confirm-import", "", "Ripristina");
    }
  } catch (error) {
    if (target.type === "checkbox") target.checked = !target.checked;
    showToast(error.message, 5000);
  }
});

document.addEventListener("submit", event => {
  const form = event.target;
  const type = form.dataset.form;
  if (!type) return;
  event.preventDefault();
  const fields = new FormData(form);
  const get = name => String(fields.get(name) || "").trim();
  try {
    if (type === "create-trip") {
      if (composing.has(form.elements.name)) return;
      if (!updateTripCreation(form, tripDraft)) return;
      form.dataset.saving = "true";
      form.querySelector('[type="submit"]').disabled = true;
      const value = saveTrip({ name: get("name"), startDate: get("startDate"), endDate: get("endDate"), currency: "EUR" });
      Object.assign(tripDraft, { name: "", startDate: "", endDate: "" });
      history.replaceState(history.state, "", tripUrl(value.id));
      resetScroll = true;
      safeRender({ navigate: true });
      showToast("Viaggio creato.");
    }
    if (type === "trip-cover") {
      if (form.querySelector('[type="submit"]').disabled) return;
      saveTripCover(form.dataset.id, { color: get("color"), photo: coverDrafts.get(form).photo });
      saved("Card aggiornata.");
    }
    if (type === "quick-category") {
      if (get("name") && !composing.has(form.elements.name)) editItem(undefined, { ...addDefaults, groupId: null, categoryName: get("name") });
    }
    if (type === "catalog") {
      saveCatalogCategory(get("name"), form.dataset.id);
      refresh();
      catalogDialog();
      showToast("Catalogo aggiornato.");
    }
    if (type === "group-notes") {
      saveGroupNotes(trip.id, form.dataset.id, get("notes"));
      saved("Note aggiornate.");
    }
    if (type === "journal") {
      const note = saveJournal(trip.id, get("text"), form.dataset.id);
      if (form.dataset.expanded === "true") { refresh(); journalsDialog(); }
      else if (form.closest("#modal-root")) saved(form.dataset.id ? "Appunto aggiornato." : "Appunto aggiunto.");
      else {
        state.journalDraft = "";
        refresh();
        app.querySelector('[data-form="journal"] textarea')?.focus({ preventScroll: true });
        showToast("Appunto aggiunto.");
      }
      if (!form.dataset.id && page === "overview" && form.closest("#modal-root")) reveal('[data-journal="' + CSS.escape(note.id) + '"]');
    }
    if (type === "inline") {
      const groupId = form.dataset.group;
      const title = get("title");
      if (!title || composing.has(form.elements.title)) return;
      const task = get("kind") === "task";
      const item = saveItem(trip.id, { title, groupId: groupId || null, hasCheckbox: task });
      state.kinds.set(groupId, get("kind"));
      state.drafts.delete(groupId);
      const results = inlineInsertion(item, trip, tripData(getData(), trip.id));
      const section = form.closest(".group");
      section.querySelector(".entries").insertAdjacentHTML("beforeend", results.row);
      const summary = section.querySelector(".group-toggle small");
      summary.textContent = results.groupSummary;
      summary.hidden = !results.groupSummary;
      const totals = app.querySelector("#notebook-totals");
      totals.innerHTML = results.totals;
      totals.hidden = state.group !== undefined || !results.totals;
      form.elements.title.value = "";
      form.elements.title.focus({ preventScroll: true });
      form.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
    if (type === "item") {
      const values = readFields(form);
      const item = saveItem(trip.id, values, form.dataset.id);
      if (page === "notebook" && !state.query && state.filter === "all") state.closed.delete(item.groupId || "");
      saved(form.dataset.id ? "Informazione aggiornata." : "Informazione aggiunta.");
      if (!form.dataset.id && page === "notebook" && !state.query && state.filter === "all") {
        reveal('[data-entry="' + CSS.escape(item.id) + '"]');
      }
      if (!form.dataset.id && page !== "notebook") reveal('[data-entry="' + CSS.escape(item.id) + '"]');
    }
    if (type === "trip") {
      const value = saveTrip({ name: get("name"), startDate: get("startDate"), endDate: get("endDate"), currency: get("currency").toUpperCase() }, form.dataset.id);
      closeModal({ force: true, navigateTo: !form.dataset.id ? tripUrl(value.id) : "" });
      refresh();
      showToast(form.dataset.id ? "Viaggio aggiornato." : "Viaggio creato.");
    }
    if (type === "group") {
      const group = saveGroup(trip.id, get("name"), form.dataset.id);
      if (!form.dataset.id) { state.filter = "all"; state.query = ""; }
      if (form.dataset.id) saved("Categoria rinominata.");
      else {
        closeModal({ force: true, navigateTo: state.base + "/notebook/category/" + encodeURIComponent(group.id) });
        showToast("Categoria disponibile.");
      }
    }
    if (type === "day") {
      const day = saveDay(trip.id, Number(form.dataset.index), get("name"));
      saved("Giornata salvata.");
      reveal('[data-day-section="' + CSS.escape(day.id) + '"]');
    }
  } catch (error) {
    if (type === "create-trip") {
      delete form.dataset.saving;
      updateTripCreation(form, tripDraft);
    }
    const notice = form.querySelector("[data-error]");
    if (notice) { notice.hidden = false; notice.textContent = error.message; }
    else showToast(error.message, 5000);
  }
});

history.scrollRestoration = "manual";
window.addEventListener("hashchange", () => safeRender({ navigate: true }));
app.addEventListener("toggle", event => {
  if (event.target.matches(".past-trips")) pastExpanded = event.target.open;
}, true);

function refreshHomeDate() {
  if (!trip && page !== "create-trip" && homeDay !== todayKey() && !document.querySelector("#modal-root .modal")) refresh();
}

function scheduleHomeDate() {
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 100);
  setTimeout(() => {
    refreshHomeDate();
    scheduleHomeDate();
  }, midnight - Date.now());
}

document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshHomeDate(); });
window.addEventListener("focus", refreshHomeDate);
window.addEventListener("pageshow", refreshHomeDate);
scheduleHomeDate();

function refreshOverviewClock() {
  if (!trip || page !== "overview" || document.hidden || document.querySelector("#modal-root .modal")) return;
  try {
    const data = tripData(getData(), trip.id);
    if (renderedOverviewTime !== overviewTimeKey(trip, data)) refresh();
  } catch { refresh(); }
}

function scheduleOverviewClock() {
  clearTimeout(overviewTimer);
  overviewTimer = setTimeout(() => {
    refreshOverviewClock();
    if (trip && page === "overview") scheduleOverviewClock();
  }, 60_100 - Date.now() % 60_000);
}

document.addEventListener("visibilitychange", refreshOverviewClock);
window.addEventListener("focus", refreshOverviewClock);
window.addEventListener("pageshow", refreshOverviewClock);
window.addEventListener("storage", event => {
  if (event.key === STORAGE_KEY && !document.querySelector("#modal-root .modal")) refresh();
});

safeRender({ navigate: true });
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./service-worker.js", { updateViaCache: "none" }).catch(error => {
    console.warn("Ithaca: cache offline non disponibile.", error.message);
  });
}
