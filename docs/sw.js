// غيّر الرقم مع كل تعديل في ملفات التطبيق عشان الموبايلات تحمل النسخة الجديدة
const CACHE = "youth-v6";
// أي ملف جديد لازم يتضاف هنا عشان يشتغل أوفلاين
const FILES = [
  "./",
  "index.html",
  "config.js",
  "css/base.css",
  "css/components.css",
  "css/forms.css",
  "css/screens.css",
  "css/layout.css",
  "css/overlays.css",
  "css/print.css",
  "js/core/apply.js",
  "js/core/auth.js",
  "js/core/config.js",
  "js/core/index.js",
  "js/core/storage.js",
  "js/core/store.js",
  "js/core/sync.js",
  "js/core/utils.js",
  "js/features/messages.js",
  "js/layout/chrome.js",
  "js/main.js",
  "js/pages/activities/check.js",
  "js/pages/activities/details.js",
  "js/pages/activities/form.js",
  "js/pages/activities/list.js",
  "js/pages/activities/payment.js",
  "js/pages/activities/shared.js",
  "js/pages/alerts/alerts.js",
  "js/pages/alerts/page.js",
  "js/pages/attendance/controls.js",
  "js/pages/attendance/page.js",
  "js/pages/cards.js",
  "js/pages/export/files.js",
  "js/pages/export/page.js",
  "js/pages/export/reports.js",
  "js/pages/home.js",
  "js/pages/login.js",
  "js/pages/scan.js",
  "js/pages/servants/absent.js",
  "js/pages/servants/report-form.js",
  "js/pages/servants/reports.js",
  "js/pages/servants/shared.js",
  "js/pages/settings/account.js",
  "js/pages/settings/more.js",
  "js/pages/settings/sync.js",
  "js/pages/users/form.js",
  "js/pages/users/list.js",
  "js/pages/youth/filters.js",
  "js/pages/youth/form.js",
  "js/pages/youth/list.js",
  "js/pages/youth/profile.js",
  "js/pages/youth/tabs/attendance.js",
  "js/pages/youth/tabs/confession.js",
  "js/pages/youth/tabs/info.js",
  "js/pages/youth/tabs/points.js",
  "js/pages/youth/tabs/private.js",
  "js/pages/youth/tabs/visits.js",
  "js/router.js",
  "js/shared/constants.js",
  "js/shared/data.js",
  "js/shared/dom.js",
  "js/shared/format.js",
  "js/shared/forms.js",
  "js/shared/icons.js",
  "js/shared/nav.js",
  "js/shared/state.js",
  "js/ui/camera.js",
  "js/ui/components.js",
  "js/ui/contact.js",
  "js/ui/feedback.js",
  "js/ui/note-card.js",
  "js/ui/qr.js",
  "fonts/cairo-arabic-400-normal.woff2",
  "fonts/cairo-arabic-600-normal.woff2",
  "fonts/cairo-arabic-700-normal.woff2",
  "fonts/cairo-latin-400-normal.woff2",
  "fonts/cairo-latin-600-normal.woff2",
  "fonts/cairo-latin-700-normal.woff2",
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
