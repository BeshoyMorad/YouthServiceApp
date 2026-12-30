import { $, esc } from "../shared/dom.js";
import { C } from "../core/index.js";
import { icon } from "../shared/icons.js";
import { toast } from "../ui/feedback.js";
import { wa } from "../ui/contact.js";

// الأسماء المركبة: عبد المسيح، أبو سيفين...
const firstName = (name) => {
  const w = String(name).trim().split(/\s+/);
  return /^(عبد|أبو|ابو|مار)$/.test(w[0]) && w[1] ? w[0] + " " + w[1] : w[0];
};

const TEXTS = {
  absent: (n, parent) =>
    parent
      ? `سلام ونعمة، بنطمن على ${n} لأنه وحشنا في اجتماع ثانوي. يا ترى هو بخير؟ 🙏`
      : `ازيك يا ${n}؟ وحشتنا في اجتماع ثانوي، مستنيينك المرة الجاية 🙏`,
  birthday: (n) => `كل سنة وانت طيب يا ${n} 🎉 ربنا يبارك حياتك ويفرحك.`,
  servant: (n) => `ازيك يا ${n}؟ افتقدناك في الخدمة، طمني عليك 🙏`,
};

const TITLES = {
  absent: "رسالة افتقاد",
  birthday: "تهنئة عيد ميلاد",
  servant: "رسالة للخادم",
};

function open(type, id) {
  const who =
    type === "servant"
      ? C.data().users.find((u) => u.id === id)
      : C.data().youth[id];
  if (!who) return;
  const numbers = [
    ["phone", type === "servant" ? "الخادم" : "المخدوم"],
    ["father_phone", "الأب"],
    ["mother_phone", "الأم"],
  ].filter(([k]) => who[k] && (type !== "birthday" || k === "phone"));
  if (!numbers.length) return toast("مفيش رقم موبايل متسجل", "bad");
  const text = (k) =>
    TEXTS[type](firstName(who.name), k !== "phone") + "\n" + C.me.name;
  const d = $("#dialog");
  d.innerHTML = `<h3 class="center">${TITLES[type]}</h3><p class="center muted">${esc(who.name)}</p>
      <label>تتبعت على<select id="msg-to">${numbers.map(([k, l]) => `<option value="${k}">${l} · ${esc(who[k])}</option>`).join("")}</select></label>
      <label>الرسالة<textarea id="msg-text" rows="5"></textarea></label>
      <div class="pair"><a class="btn success" id="msg-send" target="_blank" rel="noopener">${icon("chat")} فتح واتساب</a><button class="btn ghost" id="msg-close">إلغاء</button></div>`;
  const to = $("#msg-to"),
    box = $("#msg-text"),
    send = $("#msg-send");
  const link = () =>
    (send.href = wa(who[to.value]) + "?text=" + encodeURIComponent(box.value));
  let edited = false;
  const fill = () => {
    if (!edited) box.value = text(to.value);
    link();
  };
  to.onchange = fill;
  box.oninput = () => {
    edited = true;
    link();
  };
  send.onclick = () => setTimeout(() => d.close());
  $("#msg-close").onclick = () => d.close();
  d.oncancel = null;
  d.showModal();
  fill();
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-msg]");
  if (b) open(b.dataset.msg, b.dataset.id);
});

export const msgButton = (type, id, label) =>
  `<button type="button" class="${label ? "btn ghost" : "round green"}" data-msg="${type}" data-id="${esc(id)}" aria-label="${TITLES[type]}">${icon(type === "birthday" ? "cake" : "chat")}${label ? " " + label : ""}</button>`;

export const servantActions = (u) =>
  u.phone
    ? `<span class="note-actions">${msgButton("servant", u.id)}</span>`
    : "";
