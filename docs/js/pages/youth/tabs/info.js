import { $, enc, esc } from "../../../shared/dom.js";
import { C } from "../../../core/index.js";
import { ask } from "../../../ui/feedback.js";
import { contact } from "../../../ui/contact.js";
import { go } from "../../../shared/nav.js";
import { icon } from "../../../shared/icons.js";
import { niceDate } from "../../../shared/format.js";
import { siblings } from "../../../shared/data.js";

export function infoPane(y) {
  const line = (label, value) =>
    value
      ? `<div class="info"><small>${label}</small><span>${esc(value)}</span></div>`
      : "";
  const tel = (label, n) =>
    n
      ? `<div class="info"><small>${label}</small><span dir="ltr">${esc(n)}</span><span class="note-actions">${contact(n)}</span></div>`
      : "";
  $("#pane").innerHTML =
    `<div class="card">${tel("موبايل المخدوم", y.phone)}${tel("موبايل الأب", y.father_phone)}${tel("موبايل الأم", y.mother_phone)}${line("العنوان", y.address)}${line("تاريخ الميلاد", y.birthdate && niceDate(y.birthdate))}${line("رتبة الشموسية", y.deacon_rank)}${line("الأمراض", y.illnesses)}${line("المواهب", y.talent)}${line("ملاحظات", y.notes)}${line("أب الاعتراف", y.confession_father)}${line("أصدقاؤه المقربين", y.close_friends)}${line("شغل الأب", y.father_job)}${line("شغل الأم", y.mother_job)}${line(
      "الإخوة",
      siblings(y)
        .map((x) => x.name + (x.stage ? " — " + x.stage : ""))
        .join("، "),
    )}
      ${y.gps_location ? `<a class="btn ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${enc(y.gps_location)}">${icon("pin")} فتح الخريطة</a>` : ""}</div>
      ${C.isAdmin() ? `<button class="btn ghost warn" id="del">${icon("trash")} حذف المخدوم</button>` : ""}`;
  const del = $("#del");
  if (del)
    del.onclick = async () => {
      if (await ask("حذف المخدوم", `هتحذف ${y.name}؟`, "حذف")) {
        go("#/youth");
        C.op("youth.delete", { id: y.id });
      }
    };
}
