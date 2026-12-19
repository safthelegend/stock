/* ============================================================================
   Stock The Block — service worker (Next.js static export)

   network-first  for page navigations: a stale page is worse than a slow one
                  (the delivery log changes). Each page that loads is cached,
                  so it opens offline later; offline with no copy falls back
                  to the cached home page.
   network-first  for /assets/geo/ too: it holds the map's site list, which
                  changes whenever a school or fridge is added, so a cached
                  copy would show last release's pins. Cache only offline.
   cache-first    for /_next/static/ (content-hashed, never changes) and the
                  rest of /assets/ (images, video, vendor files), refreshed
                  in the background.
   everything else (Firestore, fonts, the RSC payloads of next/link): network,
                  with a cache fallback when offline.

   Bump VERSION on release: activate() deletes every other stb-* cache.
   Registered by lib/stb/effects.ts (registerServiceWorker), production only.
   ============================================================================ */
"use strict";

var VERSION = "next-3";
var CACHE = "stb-" + VERSION;

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.add(new Request("/", { cache: "reload" })).catch(function () {}); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k.indexOf("stb-") === 0 && k !== CACHE ? caches.delete(k) : null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function put(req, res) {
  if (res && (res.ok || res.type === "opaque")) {
    var copy = res.clone();
    caches.open(CACHE).then(function (c) { c.put(req, copy); });
  }
  return res;
}

function networkFirst(req) {
  return fetch(req).then(function (res) { return put(req, res); }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) {
      return hit || caches.match("/");
    });
  });
}

function cacheFirst(req) {
  return caches.match(req).then(function (hit) {
    var net = fetch(req).then(function (res) { return put(req, res); }).catch(function () { return hit; });
    return hit || net;
  });
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.protocol !== "http:" && url.protocol !== "https:") return;
  /* Live data and sign-in: never ours to cache. */
  if (/(^|\.)(firestore|identitytoolkit|securetoken)\.googleapis\.com$/.test(url.hostname)) return;

  if (req.mode === "navigate") { e.respondWith(networkFirst(req)); return; }
  if (url.origin === location.origin && url.pathname.indexOf("/assets/geo/") === 0) {
    e.respondWith(fetch(req).then(function (res) { return put(req, res); }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || Response.error(); });
    }));
    return;
  }
  if (url.origin === location.origin && (url.pathname.indexOf("/_next/static/") === 0 || url.pathname.indexOf("/assets/") === 0)) {
    e.respondWith(cacheFirst(req));
    return;
  }
  e.respondWith(fetch(req).catch(function () {
    return caches.match(req).then(function (hit) { return hit || Response.error(); });
  }));
});
