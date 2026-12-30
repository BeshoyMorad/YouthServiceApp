import { $, $$ } from "../shared/dom.js";
import { C } from "../core/index.js";
import { alerts } from "../pages/alerts/alerts.js";
import { icon } from "../shared/icons.js";

const NAV = [
  ["home", "الرئيسية", "home"],
  ["youth", "المخدومين", "users"],
  ["scan", "Scan", "scan"],
  ["attendance", "الحضور", "check"],
  ["more", "المزيد", "grid"],
];

const SIDE = [
  ["alerts", "التنبيهات", "bell"],
  ["activities", "الأنشطة", "flag"],
  ["cards", "كروت QR", "qr"],
  ["export", "التقارير", "doc", true],
  ["users", "الخدام", "users", true],
  ["reports", "تقارير الخدام", "doc", true],
  ["absent", "متابعة الخدام", "alert", true],
  ["sync", "المزامنة", "sync"],
  ["account", "الحساب وتسجيل الخروج", "out"],
];

const TITLES = {
  home: "متابعة خدمة ثانوي",
  youth: "المخدومين",
  new: "مخدوم جديد",
  edit: "تعديل البيانات",
  attendance: "الحضور",
  scan: "Scan",
  more: "المزيد",
  alerts: "التنبيهات",
  report: "تقرير الأسبوع",
  reports: "تقارير الخدام",
  absent: "غياب الخدام",
  export: "التقارير",
  activities: "الأنشطة",
  activity: "النشاط",
  actform: "بيانات النشاط",
  check: "فحص وإضافة",
  participant: "الدفع",
  users: "الخدام",
  user: "بيانات الخادم",
  cards: "كروت QR",
  sync: "المزامنة",
  account: "الحساب",
};

const link = ([page, label, ic]) =>
  `<a href="#/${page}" data-page="${page}">${icon(ic)}<span>${label}</span></a>`;

export function chrome(page, arg) {
  const s = C.state,
    root = NAV.some((n) => n[0] === page) && !arg;
  $("#back").hidden = root;
  $("#syncnow").hidden = !C.isAdmin();
  $("#title").textContent =
    page === "youth" && arg ? "صفحة المخدوم" : TITLES[page] || TITLES.home;
  const el = $("#status");
  const [text, cls] = !navigator.onLine
    ? [`أوفلاين${s.outbox.length ? " · " + s.outbox.length : ""}`, "amber"]
    : s.outbox.length
      ? [`بيرفع ${s.outbox.length}`, "blue"]
      : C.lastError
        ? ["مشكلة مزامنة", "red"]
        : ["متزامن", "green"];
  el.textContent = text;
  el.className = cls;
  const n = alerts().filter((a) => a.type !== "birthday").length;
  $("#badge").textContent = n > 99 ? "99+" : n;
  $("#badge").hidden = !n;
  $("#nav").innerHTML =
    NAV.map(link).join("") +
    `<div class="side-only">${SIDE.filter((x) => !x[3] || C.isAdmin())
      .map(link)
      .join("")}</div>`;
  $$("#nav a").forEach((a) =>
    a.classList.toggle("on", a.dataset.page === page),
  );
}
