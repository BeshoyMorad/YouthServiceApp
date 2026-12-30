import { $, main } from "../shared/dom.js";
import { C } from "../core/index.js";
import { formData } from "../shared/forms.js";
import { route } from "../shared/nav.js";

export function loginView() {
  main.innerHTML = `<div class="login"><div class="logo"><img src="icons/icon-192.png" alt=""></div><h2>متابعة خدمة ثانوي</h2><p class="muted">كنيسة الملاك روفائيل بالعشرين</p>
      <form class="card"><label>رقم التليفون<input name="phone" autocomplete="username" required></label>
      <label>الباسورد<input name="password" type="password" autocomplete="current-password" required></label>
      <button class="btn">دخول</button><p class="err"></p></form></div>`;
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    const f = formData(e.target),
      btn = $("button", e.target);
    btn.disabled = true;
    btn.textContent = "جاري الدخول...";
    try {
      await C.login(f.phone, f.password);
      route();
    } catch (err) {
      $(".err").textContent = err.message;
      btn.disabled = false;
      btn.textContent = "دخول";
    }
  };
}
