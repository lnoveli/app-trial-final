const CACHE_NAME = "shape-rugby-v1.0.2";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./workouts.json",
  "./base.css",
  "./layout.css",
  "./components.css",
  "./animations.css",
  "./app.js",
  "./storage.js",
  "./timer.js",
  "./charts.js",
  "./workout.js",
  "./history.js",
  "./statistics.js",
  "./progression.js",
  "./calendar.js",
  "./ui.js",
  "./utils.js",
  "./icon.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  event.respondWith(
    caches.match(request).then(cached => {
      const network = fetch(request)
        .then(response => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => cached || caches.match("./index.html"));
      return cached || network;
    })
  );
});
