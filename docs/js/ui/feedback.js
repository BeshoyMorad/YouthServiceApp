import { $, esc } from "../shared/dom.js";
import { icon } from "../shared/icons.js";

export function toast(msg, type = "ok") {
  const t = $("#toast");
  t.className = type;
  t.innerHTML = `${icon(type === "ok" ? "check" : "alert")}<span>${esc(msg)}</span>`;
  t.hidden = false;
  clearTimeout(t._h);
  t._h = setTimeout(() => (t.hidden = true), 2800);
}

export function ask(title, text, yes = "تأكيد") {
  const d = $("#dialog");
  d.innerHTML = `<div class="dlg-ic">${icon("alert")}</div><h3 class="center">${esc(title)}</h3><p class="center muted">${esc(text)}</p><div class="pair"><button class="btn danger" id="yes">${esc(yes)}</button><button class="btn ghost" id="no">إلغاء</button></div>`;
  d.showModal();
  return new Promise((ok) => {
    $("#yes").onclick = () => {
      d.close();
      ok(true);
    };
    $("#no").onclick = () => {
      d.close();
      ok(false);
    };
    d.oncancel = () => ok(false);
  });
}
