import { C } from "../../core/index.js";
import { asDate } from "../../shared/format.js";
import { rows } from "../../shared/data.js";

export const TYPES = ["رحلة", "كرنفال", "مؤتمر"];

export const money = (n) => `${Math.round(n * 100) / 100} ج`;

export const activity = (id) => {
  const a = C.data().activities[id];
  return a && !a.deleted ? a : null;
};

export const monthsBefore = (date, n) => {
  const d = asDate(date);
  d.setMonth(d.getMonth() - n);
  return C.ymd(d);
};

export const participants = (aid) =>
  rows("participants").filter(
    (p) => p.activity_id === aid && C.data().youth[p.youth_id],
  );

export const paymentsOf = (aid, yid) =>
  rows("payments")
    .filter((p) => p.activity_id === aid && p.youth_id === yid)
    .sort((a, b) => b.date.localeCompare(a.date));

export const paid = (aid, yid) =>
  paymentsOf(aid, yid).reduce((s, p) => s + Number(p.amount), 0);

export const youthName = (id) => C.data().youth[id]?.name || "";

/* نسبة الانتظام = أيام حضور المخدوم ÷ الأيام اللي اتسجل فيها حضور لأي حد في الفترة */
function regularity(youthId, from, to) {
  const list = rows("attendance").filter((x) => x.date >= from && x.date <= to);
  const one = (kind) => {
    const total = new Set(list.filter((x) => x[kind]).map((x) => x.date)).size;
    const n = list.filter((x) => x[kind] && x.youth_id === youthId).length;
    return { n, total, pct: total ? Math.round((n / total) * 100) : 100 };
  };
  return { liturgy: one("liturgy"), meeting: one("meeting") };
}

export const evaluate = (a, youthId, waived) => {
  const to = a.date < C.ymd() ? a.date : C.ymd();
  const r = regularity(youthId, a.eval_from, to);
  const okL = r.liturgy.pct >= a.liturgy_pct,
    okM = waived || r.meeting.pct >= a.meeting_pct;
  return { ...r, okL, okM, ok: okL && okM };
};
