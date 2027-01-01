const CACHE = "bell-and-whisker-v0.2.3";

function scoped(path) {
  return new URL(path, self.registration.scope).href;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll([
      scoped("./"),
      scoped("./index.html"),
      scoped("./manifest.webmanifest"),
      scoped("./icon.svg"),
      scoped("./favicon.svg"),
      scoped("./favicon-32.png"),
      scoped("./favicon.ico"),
      scoped("./apple-touch-icon.png"),
      scoped("./icon-192.png"),
      scoped("./icon-512.png"),
      scoped("./icon-192-maskable.png"),
      scoped("./icon-512-maskable.png"),
    ])),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => undefined);
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match(scoped("./index.html")))),
  );
});
