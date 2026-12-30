import { $, $$, esc } from "../../../shared/dom.js";
import { C } from "../../../core/index.js";
import { ask, toast } from "../../../ui/feedback.js";
import { empty, table } from "../../../ui/components.js";
import { formData } from "../../../shared/forms.js";
import { icon } from "../../../shared/icons.js";
import { niceDate } from "../../../shared/format.js";
import { setDirty } from "../../../shared/state.js";

export function confessionPane(y, att) {
  const list = att.filter((a) => a.confession);
  $("#pane").innerHTML =
    `<div class="card"><div class="info"><small>أب الاعتراف</small><span>${esc(y.confession_father || "غير مسجل")}</span></div>
        <div class="info"><small>آخر اعتراف</small><span>${list.length ? niceDate(list[0].date) : "غير مسجل"}</span></div></div>
      <form class="card" id="confess"><h3>تسجيل اعتراف</h3><label>التاريخ<input type="date" name="date" value="${C.ymd()}" max="${C.ymd()}" required></label><button class="btn">تسجيل</button></form>
      <div class="card">${list.length ? table(["التاريخ", ""], list.map((a) => `<tr><th>${niceDate(a.date)}</th><td><button class="x" data-delc="${a.date}" aria-label="مسح">${icon("trash")}</button></td></tr>`).join("")) : empty("مفيش اعترافات مسجلة", "check")}</div>`;
  $("#confess").onsubmit = (e) => {
    e.preventDefault();
    const { date } = formData(e.target);
    setDirty(false);
    document.activeElement?.blur();
    C.op("attendance.set", { youth_id: y.id, date, confession: true });
    toast("الاعتراف اتسجل");
  };
  $$("[data-delc]").forEach(
    (b) =>
      (b.onclick = async () =>
        (await ask("مسح", "هتمسح تسجيل الاعتراف ده؟", "مسح")) &&
        C.op("attendance.set", {
          youth_id: y.id,
          date: b.dataset.delc,
          confession: false,
        })),
  );
}
