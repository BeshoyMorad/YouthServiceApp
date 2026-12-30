// غيّر الرقم مع كل تعديل في ملفات التطبيق عشان الموبايلات تحمل النسخة الجديدة
const CACHE = "youth-v5";
const FILES = [
  "./",
  "index.html",
  "style.css",
  "config.js",
  "core.js",
  "app.js",
  "servants.js",
  "messages.js",
  "activities.js",
  "exports.js", "fonts/cairo-arabic-400-normal.woff2", "fonts/cairo-latin-400-normal.woff2", "fonts/cairo-arabic-600-normal.woff2", "fonts/cairo-latin-600-normal.woff2", "fonts/cairo-arabic-700-normal.woff2", "fonts/cairo-latin-700-normal.woff2", 
  "vendor/jsQR.js",
  "vendor/qrcode.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/favicon.png",
  "icons/apple-touch-icon.png",
  "icons/icon-512.png",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) =>
        c.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))),
      )
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener("fetch", (e) => {
  if (
    e.request.method !== "GET" ||
    new URL(e.request.url).origin !== location.origin
  )
    return;
  e.respondWith(
    caches
      .match(e.request, { ignoreSearch: true })
      .then((r) => r || fetch(e.request)),
  );
});
