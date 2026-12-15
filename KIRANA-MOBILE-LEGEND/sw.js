const CACHE_NAME = "kirana-mlbb-v1.0.0-t8";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./assets/css/style.css",
  "./assets/js/app.js",
  "./assets/js/modules/utilities.js",
  "./assets/js/modules/ui.js",
  "./assets/js/modules/database.js",
  "./assets/js/modules/supabase-client.js",
  "./assets/js/modules/gear-map.js",
  "./assets/js/modules/strategy.js",
  "./assets/js/modules/game-info.js",
  "./assets/js/modules/personal-quiz.js",
  "./assets/js/modules/account-tools.js",
  "./assets/js/modules/admin-panel.js",
  "./assets/data/initial-foundation.json",
  "./assets/data/heroes-initial.json",
  "./assets/data/gear-map-initial.json",
  "./assets/data/strategy-initial.json",
  "./assets/data/game-info-initial.json",
  "./assets/data/quiz-initial.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});