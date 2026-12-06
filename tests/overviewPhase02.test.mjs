import assert from "node:assert/strict";
import test from "node:test";
import { dayOffset } from "../js/calendar.js";
import { overviewTimeKey, renderOverview } from "../js/views/tripOverview.js";

const base = "#/trip/test";
const trip = { id: "test", name: "Viaggio", currency: "EUR", cover: { color: "navy" } };
const data = (items = [], journals = []) => ({ items, journals, days: [] });
const at = (date, time = "12:00") => new Date(date + "T" + time);
const item = (id, fields = {}) => ({ id, title: id, order: 0, cost: null, paid: null, ...fields });
const rows = html => [...html.matchAll(/<li(.*?)>\s*<button[^>]*data-action="read-item" data-id="([^"]+)"/g)];

test("overview uses the saved cover, complete date tiles and inclusive calendar duration", () => {
  const photo = "data:image/jpeg;base64,/9j/AAAA";
  const dated = { ...trip, startDate: "2027-12-29", endDate: "2028-01-03", cover: { color: "earth", photo } };
  const render = (time, value = dated) => renderOverview(value, data(), base, "", new Set(), time);
  const html = render(at("2027-12-15"));
  assert.match(html, /data-color="earth"/);
  assert.ok(html.includes(photo));
  assert.match(html, /<b>14<\/b>giorni alla partenza/);
  assert.match(html, /<b>6<\/b>giorni di viaggio/);
  assert.match(html, /class="month-year">dicembre 2027.*\n[\s\S]*class="month-year">gennaio 2028/);
  assert.match(render(at("2027-12-28")), /Partenza domani/);
  assert.match(render(at("2027-12-29")), /Si parte oggi/);
  assert.match(render(at("2028-01-03")), /Ultimo giorno di viaggio/);
  assert.match(render(at("2028-01-04")), /Viaggio concluso/);
  assert.match(render(at("2027-12-02"), { ...trip, startDate: "2027-12-29" }), /Completa date[\s\S]*Da definire/);
  assert.match(render(at("2027-12-02"), trip), /Aggiungi le date[\s\S]*Aggiungi un volo[\s\S]*Aggiungi un soggiorno/);
  assert.match(render(at("2028-02-28"), { ...trip, startDate: "2028-02-28", endDate: "2028-03-01" }), /<b>3<\/b>giorni/);
  assert.equal(dayOffset("2027-03-27", "2027-03-29"), 2);
});

test("compact lists keep first two and last, and expand without changing original IDs or order", () => {
  const make = (first, count, profile) => Array.from({ length: count }, (_, i) => item(first + i, {
    profile, date: "2027-10-" + (10 + i), endDate: "2027-10-" + (11 + i)
  }));
  const routes = make("r", 7, "transport");
  const stays = make("s", 6, "stay");
  const expected = [...routes, ...stays].map(row => row.id);
  const draft = "Riga uno\nRiga due";
  const compact = renderOverview(trip, data([...stays, ...routes]), base, draft);
  assert.match(compact, /Mostra altri 4 trasporti/);
  assert.match(compact, /Mostra altri 3 soggiorni/);
  assert.ok(compact.includes(draft));
  assert.deepEqual(rows(compact).filter(row => !row[1].includes("hidden")).map(row => row[2]), ["r0", "r1", "r6", "s0", "s1", "s5"]);
  const expanded = renderOverview(trip, data([...stays, ...routes]), base, draft, new Set(["route", "stay"]));
  assert.deepEqual(rows(expanded).map(row => row[2]), expected);
  assert.ok(rows(expanded).every(row => !row[1].includes("hidden")));
  assert.doesNotMatch(renderOverview(trip, data(routes.slice(0, 4)), base), /Mostra altri|data-overview-extra/);
});

test("only known future departures are highlighted and the compact list surfaces a hidden next departure", () => {
  const dated = { ...trip, startDate: "2027-10-01", endDate: "2027-10-20" };
  const routes = Array.from({ length: 7 }, (_, index) => item("r" + index, {
    profile: "transport", date: index < 2 ? "2027-10-09" : index < 6 ? "2027-10-10" : "2027-10-11",
    time: ["07:00", "08:00", "09:00", "09:30", "12:00", "16:00", "08:00"][index],
    transport: { departureTimeZone: index === 3 ? undefined : "America/New_York", mode: "train" }
  }));
  const now = new Date("2027-10-10T14:00:00Z");
  const html = renderOverview(dated, data(routes), base, "", new Set(), now);
  assert.match(html, /<li><button[^>]+class="summary-entry entry-next"[^>]+data-id="r4"/);
  assert.deepEqual(rows(html).filter(row => !row[1].includes("hidden")).map(row => row[2]), ["r0", "r1", "r4", "r6"]);
  assert.match(html, /Mostra altri 3 trasporti/);
  assert.notEqual(overviewTimeKey(dated, data(routes), now), overviewTimeKey(dated, data(routes), new Date("2027-10-10T16:01:00Z")));
  const fold = item("fold", { profile: "transport", date: "2027-10-31", time: "02:30", transport: { departureTimeZone: "Europe/Rome" } });
  const autumn = { ...dated, endDate: "2027-11-02" };
  assert.match(renderOverview(autumn, data([fold]), base, "", new Set(), new Date("2027-10-31T00:15:00Z")), /Prossimo/);
  assert.doesNotMatch(renderOverview(autumn, data([fold]), base, "", new Set(), new Date("2027-10-31T01:00:00Z")), /Prossimo/);
});

test("overview preserves separate currencies, excludes unpinned information and displays two safe multiline notes", () => {
  const items = [item("Acconto", { cost: 48000, paid: 18000, profile: "stay", pinned: true }),
    item("Ignoto", { cost: 2800, currency: "USD" }), item("Fatto", { checked: true, hasCheckbox: true }),
    item("In sospeso", { hasCheckbox: true }), item("In evidenza", { pinned: true })];
  const notes = ["2027-01-01", "2027-01-02", "2027-01-03"].map((date, index) => ({
    id: "n" + index, createdAt: date + "T12:00:00Z", text: "riga " + index + "\n<script> https://example.test/"
  }));
  const html = renderOverview(trip, data(items, notes), base);
  assert.match(html, /Da fare[\s\S]*<strong>1<\/strong>/);
  assert.match(html, /480\s*€ · 28\s*USD/);
  assert.match(html, /300\s*€ da pagare/);
  assert.match(html, /Pagamenti non indicati/);
  assert.match(html, /In evidenza/);
  assert.equal(html.split('data-id="Acconto"').length - 1, 1);
  assert.match(html, /data-action="all-journals"/);
  assert.match(html, /riga 2[\s\S]*riga 1/);
  assert.doesNotMatch(html, /riga 0|<script>/);
  assert.match(html, /&lt;script&gt; <a href="https:\/\/example.test\//);
});
