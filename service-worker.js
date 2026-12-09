const CACHE = "hannah-avocado-v18-ext";

const FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(FILES.map(url => new Request(url, {cache: "reload"})))).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key.startsWith("hannah-avocado-") && key !== CACHE)
        .map(key => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.url.indexOf("https://lh3.googleusercontent.com/") === 0 || (event.request.url.indexOf("/ABCAdventure-app/p/") > 0)) {
    event.respondWith(caches.open("abc-thumbs-v1").then(c => c.match(event.request).then(hit => hit || fetch(event.request).then(r => { try { c.put(event.request, r.clone()); } catch (e) {} return r; }))));
    return;
  }
  if (event.request.mode === "navigate" || event.request.url.endsWith("/index.html") || event.request.url.endsWith("/service-worker.js")) {
    event.respondWith(fetch(event.request, {cache: "no-store"}).catch(() => caches.open(CACHE).then(c => c.match(event.request).then(h => h || c.match("./index.html")))));
    return;
  }
  event.respondWith(
    caches.open(CACHE).then(cache => cache.match(event.request)).then(cached => {
      if (event.request.headers.has("range")) return fetch(event.request);
      return cached || fetch(event.request);
    })
  );
});

self.addEventListener("push", event => {
  let d = {};
  try { d = event.data.json(); } catch (e) {}
  const title = d.title || "ABC Adventure 💑";
  const body = d.body || "Something new!";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
      cs.forEach(c => c.postMessage({ t: "sync", body: body }));
      return self.registration.showNotification(title, {
        body: body,
        icon: "./icon-192.png",
        badge: "./icon-192.png",
        tag: "abc-update",
        renotify: true,
        data: { url: "./" }
      });
    })
  );
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
      for (const c of cs) { if ("focus" in c) return c.focus(); }
      return clients.openWindow("./");
    })
  );
});
