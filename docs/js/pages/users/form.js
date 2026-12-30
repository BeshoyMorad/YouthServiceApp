import { $, esc, main } from "../../shared/dom.js";
import { C } from "../../core/index.js";
import { formData, gradeSelect, opt } from "../../shared/forms.js";
import { go } from "../../shared/nav.js";
import { homeView } from "../home.js";
import { section, youthRow } from "../../ui/components.js";
import { setDirty } from "../../shared/state.js";
import { toast } from "../../ui/feedback.js";
import { usersView } from "./list.js";

export function userForm(id) {
  if (!C.isAdmin()) return homeView();
  const isNew = id === "new";
  const u = isNew
    ? { role: "servant", active: true, grade: C.GRADES[0] }
    : C.data().users.find((x) => x.id === id);
  if (!u) return usersView();
  const mine = isNew ? [] : C.youth().filter((y) => y.servant_id === id);
  main.innerHTML = `<form class="card">
      <label>الاسم<input name="name" value="${esc(u.name)}" required></label><label>رقم التليفون (اسم الدخول)<input name="phone" value="${esc(u.phone)}" required></label>
      <label>الإيميل (للتقرير الأسبوعي)<input name="email" type="email" value="${esc(u.email)}"></label>
      <label>الدور<select name="role">${opt("servant", "خادم", u.role)}${opt("admin", "أمين خدمة", u.role)}</select></label><label>المرحلة${gradeSelect("grade", u.grade, "بدون")}</label>
      <label>${isNew ? "باسورد (6 على الأقل)" : "باسورد جديد (سيبه فاضي لو مش هتغيره)"}<input name="password" type="password" autocomplete="new-password" minlength="6" ${isNew ? "required" : ""}></label>
      <label class="check"><input type="checkbox" name="active" ${u.active !== false ? "checked" : ""}><span>الحساب شغال</span></label><button class="btn">حفظ</button></form>
      ${mine.length ? section(`المخدومين عنده (${mine.length})`) + `<div class="grid">${mine.map((y) => youthRow(y)).join("")}</div>` : ""}`;
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    const f = formData(e.target);
    f.active = "active" in f;
    setDirty(false);
    await C.op("user.save", { id: isNew ? C.uid() : id, ...f });
    toast("هيتحفظ مع المزامنة");
    go("#/users");
  };
}
