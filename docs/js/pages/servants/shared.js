import { C } from "../../core/index.js";
import { asDate, niceDate, weekStart } from "../../shared/format.js";
import { mark } from "../../ui/components.js";
import { rows } from "../../shared/data.js";

const WEEKS = 2;

// "من مدة" في متابعة الخدام
export const COLS = [
  ["prepared_lesson", "التحضير"],
  ["meeting", "الخدمة"],
  ["liturgy", "القداس"],
  ["communion", "التناول"],
  ["servants_meeting", "اجتماع الخدام"],
];

export const reportCell = (r, k) =>
  k === "servants_meeting" && !r.had_servants_meeting
    ? '<span class="no">لا يوجد</span>'
    : mark(r[k]);

export const reportOf = (uid, ws) => C.data().reports[uid + "_" + ws];

export const reportsOf = (uid) =>
  rows("reports")
    .filter((r) => r.user_id === uid)
    .sort((a, b) => b.week_start.localeCompare(a.week_start));

export const activeServants = () =>
  C.data()
    .users.filter((u) => u.active !== false)
    .sort((a, b) => a.name.localeCompare(b.name, "ar"));

const addDays = (d, n) => C.ymd(new Date(asDate(d).getTime() + n * 864e5));

export const reasons = (r) =>
  [
    r.absence_reason && "الخدمة: " + r.absence_reason,
    r.meeting_absence_reason && "اجتماع الخدام: " + r.meeting_absence_reason,
    r.notes,
  ]
    .filter(Boolean)
    .join(" · ");

/* اجتماع الخدام كل أسبوعين: الافتراضي من تقارير نفس الأسبوع، أو بالتبادل مع آخر اجتماع متسجل */
export function hadMeeting(ws) {
  const same = rows("reports").filter((r) => r.week_start === ws);
  if (same.length) return same.some((r) => r.had_servants_meeting);
  const held = rows("reports")
    .filter((r) => r.had_servants_meeting && r.week_start < ws)
    .map((r) => r.week_start)
    .sort()
    .pop();
  return held
    ? Math.round((asDate(ws) - asDate(held)) / (7 * 864e5)) % 2 === 0
    : true;
}

/* الخدام اللي محتاجين متابعة */
export function followUp() {
  const since = addDays(weekStart(), -7 * (WEEKS - 1));
  const visitLimit = C.ymd(new Date(Date.now() - WEEKS * 7 * 864e5));
  const out = { service: [], meeting: [], prep: [], visits: [] };
  activeServants().forEach((u) => {
    const recent = reportsOf(u.id).filter((r) => r.week_start >= since);
    const last = recent[0];
    if (last && (!last.meeting || !last.liturgy))
      out.service.push({
        u,
        text: `${[!last.meeting && "الخدمة", !last.liturgy && "القداس"].filter(Boolean).join(" و")} · أسبوع ${niceDate(last.week_start)}${last.absence_reason ? " · " + last.absence_reason : ""}`,
      });
    const m = recent.find((r) => r.had_servants_meeting);
    if (m && !m.servants_meeting)
      out.meeting.push({
        u,
        text: `أسبوع ${niceDate(m.week_start)}${m.meeting_absence_reason ? " · " + m.meeting_absence_reason : ""}`,
      });
    if (recent.length && !recent.some((r) => r.prepared_lesson))
      out.prep.push({
        u,
        text: `ما حضرش الدرس من ${WEEKS === 2 ? "أسبوعين" : WEEKS + " أسابيع"}`,
      });
    const mine = C.youth().filter((y) => y.servant_id === u.id);
    const lastVisit = rows("visits")
      .filter((v) => v.by === u.id)
      .map((v) => v.date)
      .sort()
      .pop();
    if (mine.length && (!lastVisit || lastVisit < visitLimit))
      out.visits.push({
        u,
        text: lastVisit
          ? `آخر افتقاد ${niceDate(lastVisit)}`
          : "لم يسجل أي افتقاد",
      });
  });
  return out;
}
