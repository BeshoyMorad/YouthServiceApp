import { C } from "../../core/index.js";
import { asDate, niceDate } from "../../shared/format.js";
import { rows } from "../../shared/data.js";
import { ui } from "../../shared/state.js";

export const defaultFrom = () => {
  const d = new Date();
  d.setMonth(d.getMonth() - 2);
  return C.ymd(d);
};

const inRange = (d) => d >= ui.from && d <= ui.to;

export const byName = (a, b) => a.name.localeCompare(b.name, "ar");

const count = (list, k) => list.filter((x) => x[k]).length;

const yes = (v) => (v ? "✓" : "–");

export const servants = () =>
  C.data()
    .users.filter((u) => u.active !== false)
    .sort(byName);

/* كل تقرير = قايمة أجزاء [{title, head, rows}] تتعرض وتتصدر بنفس الشكل */
function youthSummary(list) {
  const att = rows("attendance").filter((a) => inRange(a.date));
  const visits = rows("visits").filter((v) => inRange(v.date));
  const days = { liturgy: new Set(), meeting: new Set() };
  att.forEach((a) =>
    Object.keys(days).forEach((k) => a[k] && days[k].add(a.date)),
  );
  return {
    title: "ملخص",
    head: [
      "الاسم",
      "المرحلة",
      "الخادم",
      `القداسات (من ${days.liturgy.size})`,
      `الاجتماعات (من ${days.meeting.size})`,
      "التناول",
      "الاعتراف",
      "آخر اجتماع",
      "النقط",
      "الافتقاد",
    ],
    rows: [...list].sort(byName).map((y) => {
      const mine = att.filter((a) => a.youth_id === y.id),
        last = C.lastMeeting(y.id);
      return [
        y.name,
        y.grade,
        y.servant_id ? C.userName(y.servant_id) : "",
        count(mine, "liturgy"),
        count(mine, "meeting"),
        count(mine, "communion"),
        count(mine, "confession"),
        last ? niceDate(last) : "",
        C.balance(y.id),
        visits.filter((v) => v.youth_id === y.id).length,
      ];
    }),
  };
}

function youthDetails(y) {
  const att = rows("attendance")
    .filter(
      (a) =>
        a.youth_id === y.id &&
        inRange(a.date) &&
        (a.liturgy || a.meeting || a.communion),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const visits = rows("visits")
    .filter((v) => v.youth_id === y.id && inRange(v.date))
    .sort((a, b) => b.date.localeCompare(a.date));
  return [
    youthSummary([y]),
    {
      title: "سجل الحضور",
      head: ["التاريخ", "القداس", "الاجتماع", "التناول"],
      rows: att.map((a) => [
        niceDate(a.date),
        yes(a.liturgy),
        yes(a.meeting),
        yes(a.communion),
      ]),
    },
    {
      title: "الافتقاد",
      head: ["التاريخ", "الخادم", "ملاحظات"],
      rows: visits.map((v) => [
        niceDate(v.date),
        C.userName(v.by),
        v.notes || "",
      ]),
    },
  ];
}

const weeksOf = (uid) =>
  rows("reports")
    .filter(
      (r) =>
        r.user_id === uid &&
        r.week_start >=
          C.ymd(new Date(asDate(ui.from).getTime() - 6 * 864e5)) &&
        r.week_start <= ui.to,
    )
    .sort((a, b) => b.week_start.localeCompare(a.week_start));

function servantSummary(list) {
  return {
    title: "ملخص",
    head: [
      "الخادم",
      "المرحلة",
      "أسابيع متسجلة",
      "الخدمة",
      "القداسات",
      "التناول",
      "التحضير",
      "اجتماع الخدام",
      "عدد الافتقادات",
      "أولاده اللي افتقدهم",
    ],
    rows: list.map((u) => {
      const r = weeksOf(u.id),
        held = r.filter((x) => x.had_servants_meeting);
      const visits = rows("visits").filter(
        (v) => v.by === u.id && inRange(v.date),
      );
      const mine = C.youth().filter((y) => y.servant_id === u.id);
      const seen = mine.filter((y) =>
        visits.some((v) => v.youth_id === y.id),
      ).length;
      return [
        u.name,
        u.role === "admin" ? "أمين" : u.grade,
        r.length,
        count(r, "meeting"),
        count(r, "liturgy"),
        count(r, "communion"),
        count(r, "prepared_lesson"),
        `${count(held, "servants_meeting")} من ${held.length}`,
        visits.length,
        `${seen} من ${mine.length}`,
      ];
    }),
  };
}

function servantDetails(u) {
  return [
    servantSummary([u]),
    {
      title: "الأسابيع",
      head: [
        "أسبوع",
        "التحضير",
        "الخدمة",
        "القداس",
        "التناول",
        "اجتماع الخدام",
        "مجاش الخدمة ليه",
        "مجاش اجتماع الخدام ليه",
        "ملاحظات",
      ],
      rows: weeksOf(u.id).map((r) => [
        niceDate(r.week_start),
        yes(r.prepared_lesson),
        yes(r.meeting),
        yes(r.liturgy),
        yes(r.communion),
        r.had_servants_meeting ? yes(r.servants_meeting) : "لا يوجد",
        r.absence_reason || "",
        r.meeting_absence_reason || "",
        r.notes || "",
      ]),
    },
  ];
}

export function build(kind, pick) {
  if (kind === "youth") {
    const y = C.data().youth[pick];
    return y && { name: y.name, parts: youthDetails(y) };
  }
  if (kind === "grade")
    return {
      name: pick,
      parts: [youthSummary(C.youth().filter((y) => y.grade === pick))],
    };
  if (kind === "all")
    return { name: "كل المخدومين", parts: [youthSummary(C.youth())] };
  if (kind === "servant") {
    const u = servants().find((x) => x.id === pick);
    return u && { name: u.name, parts: servantDetails(u) };
  }
  return { name: "كل الخدام", parts: [servantSummary(servants())] };
}
