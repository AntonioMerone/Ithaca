import test from "node:test";
import assert from "node:assert/strict";
import { naturalDateRange } from "../js/calendar.js";
import { overviewStatus } from "../js/tripDetails.js";
import { groupedTrips, renderTripsHome } from "../js/views/tripsHome.js";
import { overviewLegs, renderOverview } from "../js/views/tripOverview.js";
import { renderExpenses } from "../js/views/notebookViews.js";

test("travel dates and countdown use calendar days and natural Italian ranges", () => {
  assert.equal(naturalDateRange("2027-02-12", "2027-02-16"), "12 – 16 febbraio 2027");
  assert.equal(naturalDateRange("2026-12-28", "2027-01-03"), "28 dicembre 2026 – 3 gennaio 2027");
  assert.equal(naturalDateRange("2027-10-12", ""), "12 ottobre 2027");
  const trip = { startDate: "2027-03-26", endDate: "2027-04-01" };
  for (const [day, label] of [
    ["2027-03-14", "Tra 12 giorni"], ["2027-03-25", "Partenza domani"],
    ["2027-03-26", "Si parte oggi"], ["2027-03-28", "Giorno 3 di 7"],
    ["2027-04-01", "Ultimo giorno di viaggio"], ["2027-04-02", "Viaggio concluso"]
  ]) assert.deepEqual(overviewStatus(trip, day), { length: 7, label });
  assert.equal(overviewStatus({}, "2027-04-02").label, "Date da definire");
});

test("home groups every trip by period, orders dates and exposes safe direct links", () => {
  const trip = (id, startDate, endDate) => ({ id, name: id, startDate, endDate, currency: "EUR" });
  const trips = [
    trip("dopo", "2027-06-08", "2027-06-12"), trip("vecchio", "2027-01-02", "2027-01-04"),
    trip("senza <date>", "", ""), trip("prima", "2027-06-02", "2027-06-08"),
    trip("recente", "2027-05-02", "2027-05-04"), trip("attuale", "2027-05-28", "2027-06-03")
  ];
  assert.deepEqual(groupedTrips(trips, "2027-06-01").map(group => group.list.map(value => value.id)),
    [["attuale"], ["prima"], ["dopo", "senza <date>"], ["recente", "vecchio"]]);
  const html = renderTripsHome({ trips, items: [] }, "2027-06-01");
  assert.match(html, /I miei viaggi/);
  assert.match(html, /href="#\/trip\/senza%20%3Cdate%3E"/);
  assert.match(html, /senza &lt;date&gt;/);
  assert.doesNotMatch(renderTripsHome({ trips: trips.slice(0, 1), items: [] }, "2027-06-01"), /Viaggi passati|Altri viaggi/);
});

test("dashboard orders legs globally and charges each original booking only once", () => {
  const a = { id: "a", title: "Roma–Tokyo", profile: "transport", date: "2027-10-12", endDate: "2027-10-13",
    time: "14:35", endTime: "10:15", order: 0, cost: 89000, paid: 89000, transport: { from: "Roma", to: "Tokyo", direction: "outbound",
      legs: [{ date: "2027-10-24", direction: "return", from: "Osaka", to: "Roma" }] } };
  const b = { id: "b", title: "Tokyo–Osaka", profile: "transport", date: "2027-10-20", order: 1, cost: null, paid: null,
    transport: { from: "Tokyo", to: "Osaka", direction: "intermediate" } };
  const c = { id: "c", title: "Arrivo senza partenza", profile: "transport", endDate: "2027-10-22", order: 2, cost: null, paid: null };
  const items = [b, a, c];
  const dates = new Map(items.map(item => [item.id, item.date]));
  assert.deepEqual(overviewLegs(items, dates).map(leg => leg.item.id), ["a", "b", "c", "a"]);
  const html = renderOverview({ id: "t", name: "Giappone", currency: "EUR" }, { items, days: [], journals: [] }, "#/trip/t");
  assert.match(html, /Andata[\s\S]*Volo intermedio[\s\S]*Ritorno/);
  assert.match(html, /Arrivo <time datetime="2027-10-13">mercoledì 13 ottobre/);
  assert.equal((html.match(/<strong>890\s*€<\/strong>/g) || []).length, 1);
});

test("due expenses match the dashboard debt without treating unknown payments as debt", () => {
  const trip = { id: "t", name: "Parigi", currency: "EUR" };
  const make = (id, paid, currency) => ({ id, title: id, cost: 10000, paid, currency, notes: "" });
  const items = [make("Residuo", 2500, "EUR"), make("Saldato", 10000, "EUR"), make("Stato ignoto", null, "USD"), make("Da saldare", 0, "USD")];
  const data = { items, groups: [], days: [], journals: [] };
  const html = renderExpenses(trip, data, "", true);
  assert.match(renderOverview(trip, data, "#/trip/t"), /href="#\/trip\/t\/expenses\/due"/);
  assert.match(html, /Residuo/);
  assert.match(html, /Da saldare/);
  assert.match(html, /Riepilogo EUR[\s\S]*Riepilogo USD/);
  assert.doesNotMatch(html, /Saldato|Stato ignoto/);
  assert.match(html, /Pagamento non indicato/);
});
