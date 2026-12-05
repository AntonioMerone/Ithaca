import { escape as e, completion, notebookMatches, totals, formatMoney, itinerary, expenseItems, tripPeriod, periods, searchText } from "../notebookModel.js";
import { dateLabel, dateRange, todayKey } from "../calendar.js";
import { noteMarkup } from "../components/notebookEditor.js";
import { paymentLabel } from "./tripOverview.js";

const button = (action, label, attributes = "") => `<button type="button" class="quiet" data-action="${action}" ${attributes}>${label}</button>`;
const record = id => `data-id="${e(id)}"`;

function sum(items, trip) {
  return totals(items, trip).map(total => formatMoney(total.total, total.currency)).join(" · ");
}

function groupSummary(items, trip) {
  const progress = completion(items);
  return [progress.total ? `${progress.done}/${progress.total} completati` : "", sum(items, trip)].filter(Boolean).join(" · ");
}

export function inlineInsertion(item, trip, data) {
  const groupItems = data.items.filter(value => value.groupId === item.groupId || (!item.groupId && !data.groups.some(group => group.id === value.groupId)));
  return { row: row(item, trip), groupSummary: groupSummary(groupItems, trip), totals: notebookTotals(trip, data.items) };
}

function row(item, trip, extra = "", showDate = true) {
  const cost = item.cost !== null ? formatMoney(item.cost, item.currency || trip.currency) : "";
  const date = showDate ? dateRange(item.date, item.endDate) : "";
  const preview = item.notes.trim().split("\n")[0];
  return `<li class="entry ${item.hasCheckbox && item.checked ? "entry-done" : ""}" data-entry="${e(item.id)}">
    ${item.hasCheckbox ? `<label class="tick"><input type="checkbox" data-action="toggle-item" ${record(item.id)} aria-label="${e(item.title)}" ${item.checked ? "checked" : ""}></label>` : '<span class="entry-dot" aria-hidden="true"></span>'}
    <button class="entry-open" type="button" data-action="read-item" ${record(item.id)}><strong>${e(item.title)}</strong>
      ${extra || date || preview ? `<span>${e(extra || date || preview)}</span>` : ""}</button>
    ${cost ? `<span class="entry-cost">${e(cost)}</span>` : ""}
  </li>`;
}

function inline(groupId, task, draft) {
  const name = groupId ? "inline-" + groupId : "inline-general";
  return `<form class="inline-entry" data-form="inline" data-group="${e(groupId)}">
    <input name="title" id="${e(name)}" value="${e(draft)}" required aria-label="Aggiungi una voce" placeholder="+ Aggiungi una voce…" autocomplete="off">
    <select name="kind" aria-label="Tipo di voce"><option value="task"${task ? " selected" : ""}>Da fare</option><option value="note"${task ? "" : " selected"}>Nota</option></select>
    <button class="icon" type="submit" aria-label="Aggiungi voce">↵</button>
  </form>`;
}

function groupSection(group, all, visible, trip, state, groups) {
  const name = group?.name || "Generale";
  const key = group?.id || "";
  const summary = groupSummary(all, trip);
  const filtered = state.filter !== "all" || Boolean(state.query.trim());
  const open = filtered || !state.closed.has(key);
  const groupIndex = groups.indexOf(group);
  return `<section class="paper group" data-group-section="${e(key)}">
    <header class="group-header">
      <button class="group-toggle" type="button" data-action="collapse" ${record(key)} aria-expanded="${open}" ${filtered ? "disabled" : ""}>
        <span class="chevron" aria-hidden="true">${open ? "⌄" : "›"}</span><span><strong>${e(name)}</strong><small ${summary ? "" : "hidden"}>${e(summary)}</small></span>
      </button>
      ${group ? `<details class="group-tools"><summary class="icon" aria-label="Azioni categoria ${e(name)}">⋯</summary><div>
        ${button("rename-group", "Rinomina", record(key))}
        ${groupIndex > 0 ? button("move-group", "Sposta su", record(key) + ' data-offset="-1"') : ""}
        ${groupIndex < groups.length - 1 ? button("move-group", "Sposta giù", record(key) + ' data-offset="1"') : ""}
        ${button("delete-group", "Rimuovi dal viaggio", record(key))}
      </div></details>` : ""}
    </header>
    <div ${open ? "" : "hidden"}><ul class="entries">${visible.map(item => row(item, trip)).join("")}</ul>
    ${filtered ? "" : inline(key, state.kinds.get(key) !== "note", state.drafts.get(key))}</div>
  </section>`;
}

export function notebookResults(trip, data, state) {
  const groups = [...data.groups].sort((a, b) => a.order - b.order);
  const known = new Set(groups.map(group => group.id));
  const matches = new Set(notebookMatches(data.items, groups, state).map(item => item.id));
  const bucket = new Map([[null, []], ...groups.map(group => [group.id, []])]);
  for (const item of data.items) bucket.get(known.has(item.groupId) ? item.groupId : null).push(item);
  const filtered = state.filter !== "all" || Boolean(state.query.trim());
  if (!filtered && state.group === undefined) {
    const links = [null, ...groups].map(group => {
      const items = bucket.get(group?.id || null);
      if (!group && !items.length && groups.length) return "";
      const count = items.length === 1 ? "1 voce" : items.length + " voci";
      const label = [count, groupSummary(items, trip)].filter(Boolean).join(" · ");
      return `<li><a data-action="open-category" href="${state.base}/notebook/category/${encodeURIComponent(group?.id || "")}"><strong>${e(group?.name || "Generale")}</strong><span>${e(label)}</span><span aria-hidden="true">›</span></a></li>`;
    }).join("");
    return `<ul class="category-index paper">${links}</ul>`;
  }
  const search = state.query.trim();
  const extras = search ? [
    ...groups.filter(group => searchText(group.name + " " + group.notes, search)).map(group =>
      `<li><a data-action="open-category" ${searchText(group.notes, search) ? 'data-notes="true"' : ""} href="${state.base}/notebook/category/${encodeURIComponent(group.id)}"><strong>${e(group.name)}</strong><span>Categoria</span><span aria-hidden="true">›</span></a></li>`),
    ...data.journals.filter(note => searchText(note.text, search)).map(note =>
      `<li><button class="overview-row" type="button" data-action="read-journal" data-id="${e(note.id)}"><strong>${e(note.text.slice(0, 100))}</strong><span>Appunto del viaggio</span></button></li>`)
  ] : [];
  const sections = [null, ...groups].map(group => {
    if (!search && state.group !== undefined && (group?.id || "") !== state.group) return "";
    const all = bucket.get(group?.id || null);
    const visible = all.filter(item => matches.has(item.id));
    if (filtered && !visible.length || !group && !all.length && groups.length && state.group !== "") return "";
    return groupSection(group, all, visible, trip, state, groups);
  }).join("");
  return (extras.length ? `<ul class="category-index paper">${extras.join("")}</ul>` : "") + sections ||
    `<div class="blank"><h2>${state.query ? "Nessun risultato" : "Nessuna voce in questo filtro"}</h2><p>${state.query ? "Prova un’altra parola." : "Torna a Tutti per vedere il quaderno."}</p></div>`;
}

function notebookTotals(trip, items) {
  const progress = completion(items);
  const cost = sum(items, trip);
  return [progress.total ? `<span><b>${progress.total - progress.done}</b> da fare</span>` : "", cost ? `<span><b>${e(cost)}</b> registrati</span>` : ""].join("");
}

export function renderNotebook(trip, data, state) {
  const indicators = notebookTotals(trip, data.items);
  const inside = state.group !== undefined;
  const group = data.groups.find(value => value.id === state.group);
  return `<section aria-labelledby="page-title">
    <header class="page-heading"><div>${inside ? `<a class="quiet category-back" href="${state.base}/notebook">← Quaderno</a>` : `<p class="eyebrow">${e(trip.name)}</p>`}<h1 id="page-title">${e(inside ? group?.name || "Generale" : "Quaderno")}</h1></div></header>
    <div class="summary-line" id="notebook-totals" ${indicators && !inside ? "" : "hidden"}>${indicators}</div>
    <div class="notebook-toolbar"><div class="segmented" role="group" aria-label="Filtra voci" id="notebook-filters" ${state.query.trim() ? "hidden" : ""}>${[["all", "Tutti"], ["todo", "Da fare"], ["done", "Fatti"]].map(([value, label]) => `<button type="button" data-action="filter" data-id="${value}" aria-pressed="${state.filter === value}">${label}</button>`).join("")}</div>
    ${inside ? "" : button("new-group", "+ Categoria") + button("catalog", "Catalogo")}</div>
    <label class="search"><span aria-hidden="true">⌕</span><input id="notebook-search" type="search" aria-label="Cerca nel viaggio" placeholder="Cerca nel viaggio" value="${e(state.query)}" autocomplete="off"></label>
    <div id="notebook-results" class="section-stack">${notebookResults(trip, data, state)}</div>
    ${group ? `<section class="overview-block category-notes" id="category-notes"><header class="overview-section-header"><h2>Note della categoria</h2>${button("edit-group-notes", group.notes ? "Modifica" : "+ Nota", record(group.id))}</header>
      ${group.notes ? `<div class="note-copy">${noteMarkup(group.notes, group.id, "group")}</div>` : ""}</section>` : ""}
  </section>`;
}

export function renderItinerary(trip, data) {
  const plan = itinerary(trip, data);
  const today = todayKey();
  return `<section aria-labelledby="page-title">
    <header class="page-heading"><div><p class="eyebrow">${e(trip.name)}</p><h1 id="page-title">Itinerario</h1></div>
      ${plan.days.some(day => day.date === today) ? button("jump-today", "Oggi") : ""}</header>
    ${plan.truncated ? '<p class="notice">Sono mostrate le prime 366 giornate vuote e tutte quelle con voci o luoghi.</p>' : ""}
    <div class="section-stack">${plan.days.map(day => {
      const { date, index } = day;
      const title = date ? dateLabel(date, true) : "Giorno " + (index + 1);
      const attrs = `data-date="${e(date)}" data-index="${index ?? ""}" data-day="${e(day.day?.id)}"`;
      const caption = [date && index !== null ? "Giorno " + (index + 1) : "", day.day?.place, day.outside ? "Fuori dalle date del viaggio" : ""].filter(Boolean).join(" · ");
      return `<section class="paper day" ${date === today ? 'id="today"' : ""} data-day-section="${e(day.day?.id || date)}">
        <header class="day-header"><div><h2>${e(title)}</h2>${caption ? `<p>${e(caption)}</p>` : ""}</div>
          <div class="day-actions">${index !== null && index < 366 ? button("edit-day", day.day?.id && !date ? "Modifica" : "Luogo", attrs) : ""}${button("add-day-item", "+ Voce", attrs)}</div></header>
        ${day.events.length ? `<ul class="entries">${day.events.map(event => row(event.item, trip, [event.time || "Senza orario", event.label].filter(Boolean).join(" · "), false)).join("")}</ul>` : '<p class="day-empty">Giornata libera</p>'}
      </section>`;
    }).join("")}</div>
    <div class="day-bottom">${button("new-day", "+ Giornata")}</div>
    <section class="paper ideas"><header class="day-header"><h2>Idee senza data</h2>${button("new-idea", "+ Idea")}</header>
      ${plan.ideas.length ? `<ul class="entries">${plan.ideas.map(item => row(item, trip)).join("")}</ul>` : '<p class="day-empty">Tieni qui le tappe che vuoi organizzare più avanti.</p>'}
    </section>
  </section>`;
}

export function renderExpenses(trip, data, filter = "") {
  const costs = expenseItems(data.items);
  const names = new Map(data.groups.map(group => [group.id, group.name]));
  const buckets = new Map();
  for (const item of costs) {
    const key = names.has(item.groupId) ? item.groupId : "general";
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(item);
  }
  const active = buckets.has(filter) ? filter : "";
  const visible = active ? buckets.get(active) : costs;
  return `<section aria-labelledby="page-title">
    <header class="page-heading"><div><p class="eyebrow">${e(trip.name)}</p><h1 id="page-title">Spese</h1></div></header>
    ${costs.length ? `<div class="expense-summaries">${totals(costs, trip).map(total => `<section class="expense-summary" aria-label="Riepilogo ${e(total.currency)}">
      <div><span>Costo totale</span><strong>${formatMoney(total.total, total.currency)}</strong></div>
      <div><span>Pagato</span><strong>${formatMoney(total.paid, total.currency)}</strong></div>
      <div><span>Da pagare</span><strong>${formatMoney(total.due, total.currency)}</strong></div>
      ${costs.some(item => (item.currency || trip.currency) === total.currency && item.paid === null) ? `<p>Pagamento non indicato · <b>${formatMoney(total.unknown, total.currency)}</b></p>` : ""}
    </section>`).join("")}</div>
    <div class="expense-categories"><h2>Per categoria</h2>
      ${button("expense-filter", "Tutte", `data-id="" aria-pressed="${!active}"`)}
      ${[...buckets].map(([key, items]) => button("expense-filter", e((names.get(key) || "Generale") + " · " + sum(items, trip)), `data-id="${e(key)}" aria-pressed="${active === key}"`)).join("")}
    </div><div class="paper"><ul class="entries">${visible.map(item => {
      const status = [names.get(item.groupId) || "Generale", paymentLabel(item, trip)].filter(Boolean).join(" · ");
      return row(item, trip, status, false);
    }).join("")}</ul></div>` : `<div class="blank"><h2>Ancora nessuna spesa</h2><p>Aggiungi una voce con un costo per tenere il conto.</p>${button("new-item", "Aggiungi una spesa")}</div>`}
  </section>`;
}

export function tripList(trips) {
  return periods.map(period => {
    const list = trips.filter(trip => tripPeriod(trip) === period);
    if (!list.length) return "";
    return `<section class="trip-section"><h3>${period}</h3><ul>${list.map(trip => `<li>
      <a href="#/trip/${encodeURIComponent(trip.id)}" data-action="select-trip"><strong>${e(trip.name)}</strong>
      ${dateRange(trip.startDate, trip.endDate) ? `<span>${e(dateRange(trip.startDate, trip.endDate))}</span>` : ""}</a>
      ${button("edit-trip", "Modifica", record(trip.id))}</li>`).join("")}</ul></section>`;
  }).join("");
}
