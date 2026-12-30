import { $, enc, esc, main } from "../../shared/dom.js";
import { C } from "../../core/index.js";
import { TYPES, activity, monthsBefore } from "./shared.js";
import { ask, toast } from "../../ui/feedback.js";
import { formData, opt } from "../../shared/forms.js";
import { go } from "../../shared/nav.js";
import { setDirty } from "../../shared/state.js";

export function activityForm(id) {
  if (!C.isAdmin()) return go("#/activities");
  const a = (id && activity(id)) || {
    type: TYPES[0],
    date: C.ymd(),
    price: "",
    liturgy_pct: 50,
    meeting_pct: 50,
    installments: true,
  };
  const num = (k, l, max) =>
    `<label>${l}<input type="number" name="${k}" min="0" ${max ? `max="${max}"` : ""} inputmode="numeric" value="${esc(a[k])}" required></label>`;
  main.innerHTML = `<form class="card" id="act"><label>اسم النشاط<input name="name" maxlength="120" value="${esc(a.name)}" required></label>
        <label>النوع<select name="type">${TYPES.map((t) => opt(t, t, a.type)).join("")}</select></label>
        <label>تاريخ النشاط<input type="date" name="date" value="${a.date}" required></label>
        ${num("price", "السعر للفرد (جنيه)")}
        <label class="check"><input type="checkbox" name="installments" ${a.installments ? "checked" : ""}><span>مسموح بالتقسيط</span></label>
        <h3>نسبة الانتظام المطلوبة</h3>
        <label>نحسب الحضور من تاريخ<input type="date" name="eval_from" value="${a.eval_from || monthsBefore(a.date, 2)}" required></label>
        <div class="pair">${num("liturgy_pct", "القداسات %", 100)}${num("meeting_pct", "الاجتماعات %", 100)}</div>
        <button class="btn">حفظ</button>${id ? `<button type="button" class="btn ghost warn" id="del">مسح النشاط</button>` : ""}</form>`;
  const form = $("#act");
  let fromEdited = !!id;
  form.eval_from.oninput = () => (fromEdited = true);
  form.date.onchange = () => {
    if (!fromEdited && form.date.value)
      form.eval_from.value = monthsBefore(form.date.value, 2);
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const f = formData(form);
    if (f.eval_from > f.date)
      return toast("تاريخ بداية الحساب لازم يكون قبل تاريخ النشاط", "bad");
    setDirty(false);
    const aid = id || C.uid();
    await C.op("activity.save", {
      id: aid,
      name: f.name.trim(),
      type: f.type,
      date: f.date,
      eval_from: f.eval_from,
      price: Number(f.price),
      liturgy_pct: Number(f.liturgy_pct),
      meeting_pct: Number(f.meeting_pct),
      installments: "installments" in f,
    });
    toast("النشاط اتحفظ");
    location.replace("#/activity/" + enc(aid));
  };
  if (id)
    $("#del").onclick = async () => {
      if (
        !(await ask("مسح النشاط", "هيتمسح النشاط ومشتركينه من التطبيق", "مسح"))
      )
        return;
      setDirty(false);
      await C.op("activity.delete", { id });
      location.replace("#/activities");
    };
}
