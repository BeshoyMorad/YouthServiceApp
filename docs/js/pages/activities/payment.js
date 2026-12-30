import { $, $$, enc, esc, main } from "../../shared/dom.js";
import { C } from "../../core/index.js";
import { activity, money, paid, paymentsOf } from "./shared.js";
import { ask, toast } from "../../ui/feedback.js";
import { avatar, empty, stat, table } from "../../ui/components.js";
import { contact } from "../../ui/contact.js";
import { formData } from "../../shared/forms.js";
import { go, route } from "../../shared/nav.js";
import { icon } from "../../shared/icons.js";
import { niceDate } from "../../shared/format.js";
import { setDirty } from "../../shared/state.js";

export function participantView(pid) {
  const p = C.data().participants[pid];
  const a = p && !p.deleted && activity(p.activity_id);
  const y = a && C.data().youth[p.youth_id];
  if (!y) return go("#/activities");
  const list = paymentsOf(a.id, y.id),
    done = paid(a.id, y.id),
    left = Math.max(0, a.price - done);
  main.innerHTML = `<div class="profile">${avatar(y, "lg")}<h2>${esc(y.name)}</h2><p>${esc(a.name)}</p><div class="actions">${contact(y.phone || y.father_phone || y.mother_phone)}<a class="round" href="#/youth/${enc(y.id)}" aria-label="صفحة المخدوم">${icon("users")}</a></div></div>
      ${y.illnesses ? `<div class="warn-box">${icon("alert")}<span><b>أمراض / حالة صحية:</b> ${esc(y.illnesses)}</span></div>` : ""}
      ${p.exception_reason ? `<div class="warn-box">${icon("alert")}<span><b>مضاف استثناء:</b> ${esc(p.exception_reason)}</span></div>` : ""}
      <div class="stats three">${stat(money(a.price), "السعر", "flag", "blue")}${stat(money(done), "دفع", "check", "green")}${stat(money(left), "الباقي", "alert", "amber")}</div>
      ${left > 0 ? `<form class="card" id="payform"><label>${a.installments ? "المبلغ" : "المبلغ (مفيش تقسيط)"}<input type="number" name="amount" min="1" max="${left}" step="any" inputmode="decimal" value="${a.installments ? "" : left}" ${a.installments ? "" : "readonly"} required></label><button class="btn success">تسجيل دفعة</button></form>` : ""}
      <div class="card">${list.length ? table(["التاريخ", "المبلغ", "استلمه", ...(C.isAdmin() ? [""] : [])], list.map((x) => `<tr><th>${niceDate(x.date)}</th><td>${money(x.amount)}</td><td>${esc(C.userName(x.by))}</td>${C.isAdmin() ? `<td><button class="x" data-delp="${esc(x.id)}" aria-label="مسح">${icon("trash")}</button></td>` : ""}</tr>`).join("")) : empty("مفيش دفعات لسه", "doc")}</div>
      ${!list.length && (C.isAdmin() || p.added_by === C.me.id) ? `<button class="btn ghost warn" id="remove">شيل من النشاط</button>` : ""}`;
  const form = $("#payform");
  if (form)
    form.onsubmit = async (e) => {
      e.preventDefault();
      const amount = Number(formData(form).amount);
      if (!(amount > 0 && amount <= left))
        return toast("المبلغ غير صحيح", "bad");
      if (!(await ask("تسجيل دفعة", `${money(amount)} من ${y.name}`, "تسجيل")))
        return;
      setDirty(false);
      await C.op("payment.add", {
        id: C.uid(),
        activity_id: a.id,
        youth_id: y.id,
        amount,
        date: C.ymd(),
      });
      toast("الدفعة اتسجلت");
      route();
    };
  $$("[data-delp]").forEach(
    (b) =>
      (b.onclick = async () =>
        (await ask("مسح الدفعة", "هتمسح الدفعة دي؟", "مسح")) &&
        C.op("payment.delete", { id: b.dataset.delp })),
  );
  const rm = $("#remove");
  if (rm)
    rm.onclick = async () => {
      if (!(await ask("شيل من النشاط", y.name, "شيل"))) return;
      await C.op("participant.delete", { id: pid });
      location.replace("#/activity/" + enc(a.id));
    };
}
