import { $, esc, main } from "../../shared/dom.js";
import { C } from "../../core/index.js";
import { ask, toast } from "../../ui/feedback.js";
import { avatar } from "../../ui/components.js";
import { formData } from "../../shared/forms.js";
import { go, route } from "../../shared/nav.js";
import { icon } from "../../shared/icons.js";
import { setDirty } from "../../shared/state.js";

export function accountView() {
  const me = C.me;
  main.innerHTML = `<div class="profile">${avatar({ name: me.name, grade: me.grade }, "lg")}<h2>${esc(me.name)}</h2><p>${C.isAdmin() ? "أمين الخدمة" : "خادم"}${me.grade ? " · " + esc(me.grade) : ""}</p></div>
      <form class="card" id="pw"><h3>تغيير الباسورد</h3><input name="old" type="password" placeholder="الحالي" autocomplete="current-password" required><input name="password" type="password" placeholder="الجديد" autocomplete="new-password" minlength="6" required><button class="btn">تغيير</button></form>
      <button class="btn ghost warn" id="out">${icon("out")} تسجيل خروج</button>`;
  $("#pw").onsubmit = async (e) => {
    e.preventDefault();
    if (!navigator.onLine) return toast("تغيير الباسورد محتاج نت", "err");
    const before = C.state.failed.length,
      f = formData(e.target);
    e.target.reset();
    setDirty(false);
    await C.op("password.change", f);
    await C.sync();
    if (C.state.failed.length > before)
      toast(C.state.failed.at(-1).error, "err");
    else toast(C.lastError || "الباسورد اتغير", C.lastError ? "err" : "ok");
  };
  $("#out").onclick = async () => {
    const n = C.state.outbox.length;
    if (
      !(await ask(
        "تسجيل خروج",
        n
          ? `فيه ${n} عملية لسه ما اترفعتش وهتضيع.`
          : "هتتمسح البيانات من الموبايل ده.",
        "خروج",
      ))
    )
      return;
    await C.logout();
    go("#/home");
    route();
  };
}
