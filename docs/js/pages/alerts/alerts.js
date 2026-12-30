import { ABSENT_WEEKS } from "../../shared/constants.js";
import { C } from "../../core/index.js";
import { asDate, locale, niceDate, weekStart } from "../../shared/format.js";
import { enc } from "../../shared/dom.js";
import { followUp } from "../servants/shared.js";
import { myScope } from "../../shared/data.js";

export function alerts() {
  const list = [],
    s = C.state;
  s.failed.forEach((f) =>
    list.push({
      type: "sync",
      level: "red",
      ic: "alert",
      title: "عملية لم تُقبل",
      text: `${f.error} — ${C.data().youth[f.data.youth_id || f.data.id]?.name || f.data.name || f.type}`,
      href: "#/sync",
    }),
  );
  if (s.outbox.length)
    list.push({
      type: "sync",
      level: "blue",
      ic: "sync",
      title: `${s.outbox.length} عملية مستنية الرفع`,
      text: "هتترفع أول ما النت يرجع",
      href: "#/sync",
    });
  if (C.isAdmin()) {
    const missing = C.data().users.filter(
      (u) => u.active !== false && !C.data().reports[u.id + "_" + weekStart()],
    );
    if (missing.length)
      list.push({
        type: "report",
        level: "amber",
        ic: "doc",
        title: `تقارير خدام لم تسجل: ${missing.length}`,
        text: missing.map((u) => u.name).join("، "),
        href: "#/reports",
      });
    const f = followUp();
    const need = f
      ? new Set(
          [...f.service, ...f.meeting, ...f.prep, ...f.visits].map(
            (x) => x.u.id,
          ),
        ).size
      : 0;
    if (need)
      list.push({
        type: "report",
        level: "red",
        ic: "users",
        title: `خدام محتاجين متابعة: ${need}`,
        text: "غياب أو تحضير أو افتقاد",
        href: "#/absent",
      });
  }
  const week = [...Array(7)].map((_, i) =>
    C.ymd(new Date(Date.now() + i * 864e5)).slice(5),
  );
  C.youth()
    .filter((y) => y.birthdate && week.includes(y.birthdate.slice(5)))
    .forEach((y) =>
      list.push({
        type: "birthday",
        level: "pink",
        ic: "cake",
        title: `عيد ميلاد ${y.name}`,
        text:
          y.birthdate.slice(5) === C.ymd().slice(5)
            ? "النهارده 🎉"
            : `يوم ${asDate(C.ymd().slice(0, 4) + "-" + y.birthdate.slice(5)).toLocaleDateString(locale, { day: "numeric", month: "long" })}`,
        href: "#/youth/" + enc(y.id),
        yid: y.id,
        phone: y.phone,
      }),
    );
  C.absent(myScope(), ABSENT_WEEKS).forEach((x) => {
    const weeks = x.last
      ? Math.floor((Date.now() - asDate(x.last)) / (7 * 864e5))
      : 0;
    list.push({
      type: "absent",
      level: !x.last || weeks >= 6 ? "red" : "amber",
      ic: "alert",
      title: x.youth.name,
      text: x.last
        ? `غايب من ${weeks} أسابيع · آخر حضور ${niceDate(x.last)}`
        : "لم يسجل له أي حضور اجتماع",
      sub: x.youth.grade,
      href: "#/youth/" + enc(x.youth.id),
      yid: x.youth.id,
      phone: x.youth.phone || x.youth.father_phone || x.youth.mother_phone,
    });
  });
  return list;
}
