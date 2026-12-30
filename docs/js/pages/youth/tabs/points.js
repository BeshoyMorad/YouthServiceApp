import { $, $$, esc } from "../../../shared/dom.js";
import { C } from "../../../core/index.js";
import { ask, toast } from "../../../ui/feedback.js";
import { empty, monthFilter, table } from "../../../ui/components.js";
import { formData } from "../../../shared/forms.js";
import { icon } from "../../../shared/icons.js";
import { niceDate } from "../../../shared/format.js";
import { rows } from "../../../shared/data.js";
import { setDirty } from "../../../shared/state.js";

export function pointsPane(y) {
  const all = rows("points")
    .filter((p) => p.youth_id === y.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const month = monthFilter(
      "pts",
      all.map((p) => p.date),
    ),
    list = all.filter((p) => month.match(p.date));
  const plus = list
      .filter((p) => p.amount > 0)
      .reduce((s, p) => s + p.amount, 0),
    minus = list.filter((p) => p.amount < 0).reduce((s, p) => s + p.amount, 0);
  const can = (p) => C.isAdmin() || p.by === C.me.id;
  $("#pane").innerHTML =
    `<form class="card" id="points"><h3>إضافة أو خصم</h3><input name="amount" type="number" inputmode="numeric" min="1" max="10000" placeholder="عدد النقط" required><input name="reason" placeholder="السبب" maxlength="200">
        <div class="pair"><button class="btn success" value="1">إضافة</button><button class="btn danger" value="-1">خصم</button></div></form>
      <div class="card">${month.html}<div class="sums"><span class="yes">إضافة <b dir="ltr">+${plus}</b></span><span class="neg">خصم <b dir="ltr">${minus}</b></span><span>الصافي <b dir="ltr">${plus + minus}</b></span></div>
      ${
        list.length
          ? table(
              ["التاريخ", "النقط", "السبب", "الخادم", ""],
              list
                .map(
                  (p) =>
                    `<tr><th>${niceDate(p.date)}</th><td><span class="badge ${p.amount > 0 ? "ok" : "bad"}" dir="ltr">${p.amount > 0 ? "+" : ""}${p.amount}</span></td><td class="wrap">${esc(p.reason)}</td><td>${esc(C.userName(p.by))}</td><td>${can(p) ? `<button class="x" data-delp="${esc(p.id)}" aria-label="مسح">${icon("trash")}</button>` : ""}</td></tr>`,
                )
                .join(""),
            )
          : empty("مفيش نقط في الفترة دي", "star")
      }</div>`;
  $("#points").onsubmit = (e) => {
    e.preventDefault();
    const f = formData(e.target),
      sign = Number(e.submitter?.value || 1);
    const amount = Math.round(Math.abs(Number(f.amount))) * sign;
    if (!amount) return;
    setDirty(false);
    document.activeElement?.blur();
    C.op("points.add", {
      id: C.uid(),
      youth_id: y.id,
      amount,
      reason: f.reason,
      date: C.ymd(),
    });
    toast(amount > 0 ? `اتضافت ${amount} نقطة` : `اتخصمت ${-amount} نقطة`);
  };
  $$("[data-delp]").forEach(
    (b) =>
      (b.onclick = async () =>
        (await ask("مسح النقط", "هتمسح السطر ده من سجل النقط؟", "مسح")) &&
        C.op("points.delete", { id: b.dataset.delp })),
  );
}
