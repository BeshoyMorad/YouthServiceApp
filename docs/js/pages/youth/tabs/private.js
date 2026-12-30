import { $, $$, esc } from "../../../shared/dom.js";
import { C } from "../../../core/index.js";
import { ask, toast } from "../../../ui/feedback.js";
import { empty } from "../../../ui/components.js";
import { formData } from "../../../shared/forms.js";
import { icon } from "../../../shared/icons.js";
import { niceDate } from "../../../shared/format.js";
import { rows } from "../../../shared/data.js";
import { setDirty } from "../../../shared/state.js";

export function privatePane(y) {
  const flags = C.data().special[y.id] || {};
  const list = rows("specialNotes")
    .filter((n) => n.youth_id === y.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const box = (k, label) =>
    `<label class="check"><input type="checkbox" data-flag="${k}" ${flags[k] ? "checked" : ""}><span>${label}</span></label>`;
  $("#pane").innerHTML =
    `<div class="warn-box">${icon("lock")}<span>المعلومات دي بيشوفها <b>أمين الخدمة والخادم المسئول</b> بس.</span></div>
      <div class="card"><div class="checks">${box("special_case", "حالة خاصة")}${box("lords_brother", "إخوة رب")}</div></div>
      <form class="card" id="private"><h3>إضافة متابعة</h3><textarea name="text" rows="3" maxlength="3000" placeholder="آخر التطورات" required></textarea><button class="btn">حفظ بتاريخ النهارده</button></form>
      <div class="card">${list.length ? list.map((n) => `<div class="log"><div class="grow"><small>${niceDate(n.date)} · ${esc(C.userName(n.by))}</small><p>${esc(n.text)}</p></div>${C.isAdmin() || n.by === C.me.id ? `<button class="x" data-dels="${esc(n.id)}" aria-label="مسح">${icon("trash")}</button>` : ""}</div>`).join("") : empty("مفيش متابعات لسه", "doc")}</div>`;
  $$("[data-flag]").forEach(
    (c) =>
      (c.onchange = () => {
        document.activeElement?.blur();
        C.op("special.set", { id: y.id, [c.dataset.flag]: c.checked });
      }),
  );
  $("#private").onsubmit = (e) => {
    e.preventDefault();
    const { text } = formData(e.target);
    if (!text.trim()) return;
    setDirty(false);
    document.activeElement?.blur();
    C.op("special.note", {
      id: C.uid(),
      youth_id: y.id,
      date: C.ymd(),
      text: text.trim(),
    });
    toast("المتابعة اتحفظت");
  };
  $$("[data-dels]").forEach(
    (b) =>
      (b.onclick = async () =>
        (await ask("مسح المتابعة", "هتمسح المتابعة دي؟", "مسح")) &&
        C.op("special.delete", { id: b.dataset.dels })),
  );
}
