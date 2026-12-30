import { C } from "../core/index.js";
import { alerts } from "./alerts/alerts.js";
import { dayName, niceDate } from "../shared/format.js";
import { empty, section, stat } from "../ui/components.js";
import { esc, main } from "../shared/dom.js";
import { icon } from "../shared/icons.js";
import { myScope, rows } from "../shared/data.js";
import { noteCard } from "../ui/note-card.js";

const tile = (href, ic, label, color) =>
  `<a class="tile" href="${href}"><span class="${color}">${icon(ic)}</span>${label}</a>`;

export function homeView() {
  const me = C.me,
    all = C.youth(),
    scope = myScope(),
    list = alerts();
  const absent = list.filter((a) => a.type === "absent"),
    birthdays = list.filter((a) => a.type === "birthday");
  const today = rows("attendance").filter(
    (a) => a.date === C.ymd() && a.meeting,
  ).length;
  main.innerHTML = `<div class="hero"><small>${dayName(C.ymd())}، ${niceDate(C.ymd())}</small><h2>أهلاً ${esc(me.name)}</h2><p>${C.isAdmin() ? "أمين الخدمة" : "خادم"}${me.grade ? " · " + esc(me.grade) : ""}</p></div>
      <div class="stats">${stat(all.length, "كل المخدومين", "users", "blue", "#/youth")}${stat(scope.length, C.isAdmin() ? "في الخدمة" : "أولادي", "star", "violet", "#/youth")}${stat(today, "اجتماع النهارده", "check", "green", "#/attendance")}${stat(absent.length, "متغيبين", "alert", "red", "#/alerts")}</div>
      ${section("الوصول السريع")}
      <div class="tiles">${tile("#/scan", "scan", "Scan", "blue")}${tile("#/attendance", "check", "الحضور", "green")}${tile("#/new", "plus", "مخدوم جديد", "violet")}${tile("#/activities", "flag", "الأنشطة", "amber")}${tile("#/cards", "qr", "كروت QR", "pink")}${C.isAdmin() ? tile("#/export", "doc", "التقارير", "violet") : ""}${C.isAdmin() ? tile("#/users", "users", "الخدام", "blue") + tile("#/reports", "doc", "تقارير الخدام", "green") + tile("#/absent", "alert", "متابعة الخدام", "amber") : ""}${tile("#/alerts", "bell", "التنبيهات", "red")}</div>
      <div class="cols"><div>${section("محتاجين افتقاد", absent.length > 4 ? "#/alerts" : "")}${absent.slice(0, 4).map(noteCard).join("") || empty("مفيش متغيبين 👌", "check")}</div>
      <div>${section("أعياد ميلاد الأسبوع")}${birthdays.map(noteCard).join("") || empty("مفيش أعياد ميلاد الأسبوع ده", "cake")}</div></div>`;
}
