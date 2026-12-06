const shapes = {
  back: '<path d="m12 5-7 7 7 7M5 12h14"/>',
  next: '<path d="m9 6 6 6-6 6"/>',
  forward: '<path d="M5 12h14m-7-7 7 7-7 7"/>',
  more: '<path d="M5 12h.01m7 0h.01m7 0h.01" stroke-width="3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  edit: '<path d="m4 20 4-1 11-11-3-3L5 16zm10-13 3 3"/>',
  overview: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8m-8 5h4"/>',
  notes: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 8h6m-6 4h6m-6 4h3"/>',
  itinerary: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 10h16m-11 5h2m3 0h2"/>',
  expenses: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M4 9V7a2 2 0 0 1 1.5-2l11-2M16 13h4m-5 0h.01"/>',
  route: '<circle cx="7" cy="5" r="2"/><circle cx="17" cy="19" r="2"/><path d="M9 5h7a4 4 0 0 1 0 8H8a3 3 0 0 0 0 6h7"/>',
  stay: '<path d="M3 19V8m18 11v-6a2 2 0 0 0-2-2h-9v5M3 16h18M6 11h1"/>',
  pin: '<path d="m12 20 1-5m-6-2 2-2 1-5m0-2h7m-2 2 1 5 2 2H7"/>',
  settings: '<path d="M4 7h3m4 0h9M4 17h9m4 0h3"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/>',
  bag: '<rect x="4" y="7" width="16" height="13" rx="3"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m-6 4v5m6-5v5"/>'
};

export function icon(name, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name]}</svg>`;
}
