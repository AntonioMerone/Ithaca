const CACHE_NAME = "ithaca-shell-fase02-1";

const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./favicon.ico",
  "./assets/icons/favicon-32x32.png",
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/maskable-192.png",
  "./assets/icons/maskable-512.png",
  "./assets/brand/ithaca-logo.png",
  "./css/reset.css",
  "./css/notebook.css",
  "./css/trips-home.css",
  "./css/trip-overview.css",
  "./js/app.js",
  "./js/calendar.js",
  "./js/components/modal.js",
  "./js/components/modalHistory.js",
  "./js/components/notebookEditor.js",
  "./js/components/addMenu.js",
  "./js/components/icons.js",
  "./js/components/toast.js",
  "./js/migration.js",
  "./js/tripDetails.js",
  "./js/tripCover.js",
  "./js/notebookModel.js",
  "./js/notebookStore.js",
  "./js/views/notebookViews.js",
  "./js/views/tripsHome.js",
  "./js/views/tripOverview.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL.map(url =>
      new Request(new URL(url, self.registration.scope), { cache: "reload" })
    )))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("ithaca-shell-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    // The entire module graph belongs to one release, including offline loads.
    const cached = await cache.match(event.request);
    if (cached) return cached;
    if (event.request.mode === "navigate") {
      const shell = await cache.match(new URL("./index.html", self.registration.scope));
      if (shell) return shell;
    }
    return fetch(event.request);
  })());
});
