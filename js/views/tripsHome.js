import { escape as e } from "../notebookModel.js";
import { dayOffset, naturalDateRange, todayKey, validDate } from "../calendar.js";
import { durationLabel, overviewStatus } from "../tripDetails.js";
import { coverColors, tripCover } from "../tripCover.js";
import { icon } from "../components/icons.js";

const recentLimit = 3;

export function groupedTrips(trips, today = todayKey()) {
  const active = [];
  const future = [];
  const undated = [];
  const past = [];
  for (const trip of trips) {
    const { startDate, endDate } = trip;
    const complete = validDate(startDate) && validDate(endDate) && endDate >= startDate;
    if (complete && endDate < today) past.push(trip);
    else if (complete && startDate <= today) active.push(trip);
    else if (validDate(startDate) && startDate >= today) future.push(trip);
    else undated.push(trip);
  }
  const byId = (a, b) => a.id.localeCompare(b.id);
  const byStart = (a, b) => a.startDate.localeCompare(b.startDate) || byId(a, b);
  active.sort(byStart);
  future.sort(byStart);
  past.sort((a, b) => b.endDate.localeCompare(a.endDate) || byId(a, b));
  return [
    { title: "In corso", tone: "current", list: active },
    { title: "Prossima partenza", tone: "upcoming", list: future.slice(0, 1) },
    { title: "Altri viaggi", tone: "other", list: [...future.slice(1), ...undated] },
    { title: "Viaggi passati", tone: "past", list: past }
  ].filter(group => group.list.length);
}

function cardDates(trip) {
  const { startDate, endDate } = trip;
  const dates = naturalDateRange(startDate, endDate);
  if (!dates) return "Date da definire";
  if (!validDate(endDate)) return "Partenza " + dates;
  if (!validDate(startDate)) return "Ritorno " + dates;
  return dates;
}

function card(trip, { main = false, upcoming = false, todo = 0, today, preview = false } = {}) {
  const { color, photo } = tripCover(trip);
  const { length, label } = overviewStatus(trip, today);
  const stat = (value, label) => `<span><b>${value}</b>${label}</span>`;
  const content = `
    ${photo ? `<img class="trip-cover-image" src="${e(photo)}" alt="" loading="lazy">` : ""}
    ${main ? `<div class="trip-card-top"><span class="trip-bag">${icon("bag", 22)}</span><span class="trip-card-status">${e(label)}</span></div>` :
      upcoming ? `<span class="trip-card-status">${e(label)}</span>` : ""}
    <strong class="trip-card-name">${e(trip.name)}</strong>
    <span class="trip-card-dates">${e(cardDates(trip))}</span>
    ${main && (length || todo) ? `<span class="trip-card-stats">${length ? stat(length, length === 1 ? "Giorno di viaggio" : "Giorni di viaggio") : ""}${todo ? stat(todo, todo === 1 ? "Cosa da fare" : "Cose da fare") : ""}</span>` :
      !main && length ? `<span class="trip-card-duration">${e(durationLabel(length))}</span>` : ""}
    ${preview ? "" : `<span class="trip-card-open">${main ? "Apri viaggio" : ""}${icon(main ? "forward" : "next", 16)}</span>`}`;
  const classes = "trip-card" + (main ? " trip-card--main" : "");
  return preview ? `<div class="${classes}" data-color="${color}">${content}</div>` :
    `<a class="${classes}" data-color="${color}" href="#/trip/${encodeURIComponent(trip.id)}">${content}</a>`;
}

export function coverPreview(trip) {
  return card(trip, { preview: true });
}

function cardRow(trip, options, tone) {
  return `<li class="trip-card-wrap${tone === "past" ? " trip-card-wrap--past" : ""}">${card(trip, options)}
    <details class="trip-card-menu"><summary id="trip-actions-${e(trip.id)}" aria-label="Azioni per ${e(trip.name)}">${icon("more", 23)}</summary>
      <div><button type="button" class="quiet" data-action="customize-trip" data-id="${e(trip.id)}">Personalizza viaggio</button></div>
    </details></li>`;
}

export function renderTripsHome(data, today = todayKey(), pastExpanded = false) {
  if (!data.trips.length) return `<section class="home-empty" aria-labelledby="page-title">
    <span class="home-empty-icon">${icon("bag", 45)}</span>
    <h1 id="page-title">C’è un mondo da vedere.</h1><p>Tutti i tuoi viaggi, in un unico posto.</p>
    <button class="primary" type="button" data-action="new-trip">${icon("plus", 20)}Crea il tuo primo viaggio</button>
    <button class="quiet" type="button" data-action="import-from-home">Importa un backup</button>
  </section>`;
  const groups = groupedTrips(data.trips, today);
  const mainTrip = groups.find(group => group.tone === "current" || group.tone === "upcoming")?.list[0];
  const todo = mainTrip ? data.items.filter(item => item.tripId === mainTrip.id && item.hasCheckbox && !item.checked).length : 0;
  const groupMarkup = ({ title, tone, list }) => {
    const count = tone === "past" ? recentLimit : list.length;
    const rows = values => values.map(trip => cardRow(trip, {
      main: trip === mainTrip, upcoming: tone === "current" || tone === "upcoming" ||
        tone === "other" && validDate(trip.startDate) && trip.startDate >= today,
      todo, today
    }, tone)).join("");
    return `<section class="home-group" aria-labelledby="trips-${tone}">
      <h2 id="trips-${tone}">${title}</h2><ul class="trip-grid">${rows(list.slice(0, count))}</ul>
      ${list.length > count ? `<details class="past-trips" ${pastExpanded ? "open" : ""}><summary><span class="past-show">Vedi tutti (${list.length})</span><span class="past-hide">Mostra meno</span>${icon("next", 16)}</summary>
        <ul class="trip-grid">${rows(list.slice(count))}</ul></details>` : ""}
    </section>`;
  };
  return `<section class="trips-home" aria-labelledby="page-title">
    <h1 id="page-title">I miei viaggi</h1>
    ${groups.map(groupMarkup).join("")}
    <div class="home-dock"><a class="primary" href="#/new-trip">${icon("plus", 20)}Nuovo viaggio</a></div>
  </section>`;
}

export function renderTripCreation(draft) {
  return `<section class="trip-create" aria-labelledby="page-title">
    <header><h1 id="page-title">Dove andiamo?</h1><p>Inizia a organizzare la tua prossima avventura.</p></header>
    <form data-form="create-trip" novalidate>
      <label class="field"><span>Nome del viaggio</span><input name="name" value="${e(draft.name)}" placeholder="Es. Sud America 2027" required autocomplete="off"></label>
      <section class="create-dates" aria-labelledby="trip-date-heading">
        <h2 id="trip-date-heading">Quando parti?</h2><p>Puoi aggiungere le date anche più avanti.</p>
        <div class="field-pair">
          <label class="field"><span>Partenza</span><input type="date" name="startDate" value="${e(draft.startDate)}" aria-describedby="create-error"></label>
          <label class="field"><span>Ritorno</span><input type="date" name="endDate" value="${e(draft.endDate)}" aria-describedby="create-error"></label>
        </div>
        <output class="create-duration" aria-live="polite" hidden></output>
        <p id="create-error" class="form-error" data-error role="alert" hidden></p>
      </section>
      <p class="create-hint">Foto, voli, alberghi, note e spese si aggiungono dentro il viaggio.</p>
      <button class="primary create-submit" type="submit" disabled>Crea il mio viaggio ${icon("forward", 19)}</button>
    </form>
  </section>`;
}

export function renderTripCustomization(trip) {
  const cover = tripCover(trip);
  return `<form class="trip-customize" data-form="trip-cover" data-id="${e(trip.id)}">
    <input type="hidden" name="photoRevision" value="0">
    <div data-cover-preview>${coverPreview(trip)}</div>
    <fieldset class="cover-colors"><legend>Colore della card</legend><div class="cover-options">
      ${Object.entries(coverColors).map(([key, label]) => `<label class="cover-option"><input type="radio" name="color" value="${key}" ${key === cover.color ? "checked" : ""}>
        <span class="cover-swatch" data-color="${key}"></span><span>${label}</span></label>`).join("")}
    </div></fieldset>
    <div class="photo-controls">
      <label class="field"><span>Foto (facoltativa)</span><input name="photo" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="cover-photo-status"></label>
      <button type="button" class="quiet" data-action="remove-trip-photo" ${cover.photo ? "" : "hidden"}>Rimuovi foto</button>
    </div>
    <p id="cover-photo-status" class="muted" role="status">${cover.photo ? "Puoi sostituire la foto scegliendo un nuovo file." : "JPEG, PNG o WebP"}</p>
    <p class="form-error" data-error role="alert" hidden></p>
    <div class="form-actions"><button class="primary" type="submit">Salva</button></div>
  </form>`;
}

export function updateTripCreation(form, draft) {
  const { name, startDate, endDate } = form.elements;
  Object.assign(draft, { name: name.value, startDate: startDate.value, endDate: endDate.value });
  endDate.min = validDate(startDate.value) ? startDate.value : "";
  startDate.max = validDate(endDate.value) ? endDate.value : "";
  const invalidDate = [startDate, endDate].some(field => field.validity.badInput || field.value && !validDate(field.value));
  const inverted = startDate.value && endDate.value && endDate.value < startDate.value;
  const error = form.querySelector("[data-error]");
  error.textContent = invalidDate ? "Inserisci una data valida." : inverted ? "Il ritorno deve essere nella stessa data della partenza o dopo." : "";
  error.hidden = !error.textContent;
  const duration = form.querySelector("output");
  const validRange = !invalidDate && !inverted && startDate.value && endDate.value;
  duration.textContent = validRange ? durationLabel(dayOffset(startDate.value, endDate.value) + 1) : "";
  duration.hidden = !validRange;
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = !name.value.trim() || Boolean(error.textContent) || Boolean(form.dataset.saving);
  return !submit.disabled;
}
