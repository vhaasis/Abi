// Offline-Cache (App-Shell). Bei Änderungen VERSION erhöhen.
const VERSION = "abi27-v5";
const SHELL = [
  "./", "index.html", "css/app.css", "manifest.webmanifest",
  "js/app.js", "js/store.js", "js/check.js", "js/plan.js", "js/feedback.js", "js/grading.js", "data/tasks/index.js", "data/tasks/common.js", "data/tasks/stochastik.js", "data/tasks/linalg.js", "data/tasks/zusatz.js", "data/tasks/teilb.js",
  "data/curriculum.js", "data/tasks/analysis.js",
  "vendor/katex/katex.min.css", "vendor/katex/katex.min.js", "vendor/katex/auto-render.min.js",
  "assets/icon.svg", "assets/icon-192.png", "assets/iqb/2025_eA_A_Analysis_1_2_abb.png",
];
self.addEventListener("install", (e) => e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // API/CDN nicht cachen
  // Netzwerk zuerst (aktuelle Version), Cache als Fallback offline
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
