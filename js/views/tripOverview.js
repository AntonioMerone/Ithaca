import { escape as e, completion, totals, formatMoney, dayDate } from "../notebookModel.js";
import { dateLabel, dateRange, validDate, dayOffset } from "../calendar.js";
import { boardLabel, DIRECTIONS, overviewStatus, recentNotes, transportLegs } from "../tripDetails.js";
import { noteMarkup } from "../components/notebookEditor.js";

const button = (action, label, id = "", css = "quiet") =>
  `<button type="button" class="${css}" data-action="${action}" data-id="${e(id)}">${label}</button>`;
const when = new Intl.DateTimeFormat("it-IT", { dateStyle: "medium", timeStyle: "short" });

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
    const parts = detail ? [
      date || item.time ? ["Check-in", dateLabel(date), item.time].filter(Boolean).join(" · ") : "",
      item.endDate || item.endTime ? ["Check-out", dateLabel(item.endDate), item.endTime].filter(Boolean).join(" · ") : ""
    ] : [dateRange(date, item.endDate)];
    parts.push(nights > 0 ? nights + (nights === 1 ? " notte" : " notti") : "", boardLabel(item));
    return parts.some(Boolean) ? `<span class="logistic-leg">${e(parts.filter(Boolean).join(" · "))}</span>` : "";
  }
  return "";
}

function overviewRow(item, trip, data) {
  return `<li><button class="overview-row" type="button" data-action="read-item" data-id="${e(item.id)}">
    <strong>${e(item.title)}</strong>${logisticsMarkup(item, trip, data) || `<span>${e(dateRange(item.date, item.endDate))}</span>`}
    ${item.cost !== null ? `<span class="overview-cost">${e(formatMoney(item.cost, item.currency || trip.currency))} · ${e(paymentLabel(item, trip))}</span>` : ""}
  </button></li>`;
}

function block(title, items, trip, data) {
  if (!items.length) return "";
  const list = values => `<ul class="overview-list">${values.map(item => overviewRow(item, trip, data)).join("")}</ul>`;
  return `<section class="overview-block"><h2>${title}</h2>${list(items.slice(0, 3))}
    ${items.length > 3 ? `<details class="overview-more"><summary>Altre voci (${items.length - 3})</summary>${list(items.slice(3))}</details>` : ""}</section>`;
}

export function renderOverview(trip, data, base, draft) {
  const status = overviewStatus(trip);
  const count = completion(data.items);
  const costs = totals(data.items, trip);
  const formatted = key => costs.filter(total => key === "total" || total[key] > 0)
    .map(total => formatMoney(total[key], total.currency)).join(" · ");
  const dates = dateRange(trip.startDate, trip.endDate);
  const ordered = [...data.items].sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999") || a.order - b.order);
  const notes = recentNotes(data.journals);
  const money = formatted("total");
  const due = formatted("due");
  return `<section aria-labelledby="page-title" class="overview">
    <header class="page-heading"><div><p class="eyebrow">Riepilogo</p><h1 id="page-title">${e(trip.name)}</h1>
      ${dates ? `<a href="${base}/itinerary" class="overview-dates">${e(dates)}${status.length ? " · " + status.length + (status.length === 1 ? " giorno" : " giorni") : ""}</a>` : ""}
      ${status.label ? `<p class="muted">${e(status.label)}</p>` : ""}</div></header>
    ${money || count.total ? `<div class="overview-shortcuts">
      ${money ? `<a href="${base}/expenses"><b>${e(money)}</b><span>Totale</span></a>` : ""}
      ${due ? `<a href="${base}/expenses"><b>${e(due)}</b><span>Da pagare</span></a>` : ""}
      ${count.total ? `<a href="${base}/notebook" data-action="todo-shortcut"><b>${count.total - count.done}</b><span>Da fare</span></a>` : ""}
    </div>` : ""}
    ${block("Trasporti", ordered.filter(item => item.profile === "transport"), trip, data)}
    ${block("Soggiorni", ordered.filter(item => item.profile === "stay"), trip, data)}
    ${block("In evidenza", ordered.filter(item => item.pinned && !["transport", "stay"].includes(item.profile)), trip, data)}
    <section class="overview-block" id="appunti"><header class="overview-section-header"><h2>Appunti</h2>
      ${notes.length ? button("all-journals", "Vedi tutti (" + notes.length + ")") : ""}</header>
      ${journalEditor(draft)}${notes.slice(0, 3).map(note => journalRow(note)).join("")}</section>
  </section>`;
}
