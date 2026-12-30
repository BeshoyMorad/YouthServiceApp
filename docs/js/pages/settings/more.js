import { C } from "../../core/index.js";
import { icon } from "../../shared/icons.js";
import { main } from "../../shared/dom.js";
import { section } from "../../ui/components.js";

const item = (href, ic, title, text) =>
  `<a class="row" href="${href}"><span class="menu-ic">${icon(ic)}</span><span class="grow"><b>${title}</b><small>${text}</small></span></a>`;

export function moreView() {
  main.innerHTML = `${section("الخدمة")}${item("#/activities", "flag", "الأنشطة", "رحلات وكرنفال ومؤتمرات والأقساط")}${item("#/cards", "qr", "كروت QR", "طباعة كروت المخدومين")}${item("#/alerts", "bell", "التنبيهات", "الغياب وأعياد الميلاد والتقارير")}
      ${C.isAdmin() ? section("الإدارة") + item("#/export", "doc", "التقارير PDF و Excel", "لولد أو مرحلة أو خادم أو الكل") + item("#/users", "users", "الخدام", "إضافة وتعديل الحسابات") + item("#/reports", "doc", "تقارير الخدام", "تسجيل ومتابعة أسبوعية") + item("#/absent", "alert", "المتغيبين من الخدام", "الخدمة والتحضير والافتقاد") : ""}
      ${section("الحساب")}${item("#/sync", "sync", "المزامنة", C.state.outbox.length ? `${C.state.outbox.length} مستني الرفع` : "كل حاجة مرفوعة")}${item("#/account", "lock", "الحساب", "الباسورد وتسجيل الخروج")}`;
}
