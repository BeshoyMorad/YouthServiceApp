import { $, esc } from "../../../shared/dom.js";
import { C } from "../../../core/index.js";
import { FIELDS } from "../../../shared/constants.js";
import {
  bindDate,
  bindToggles,
  dateInput,
  toggles,
} from "../../attendance/controls.js";
import { empty, mark, monthFilter, table } from "../../../ui/components.js";
import { niceDate } from "../../../shared/format.js";
import { ui } from "../../../shared/state.js";

export function attendancePane(y, att) {
  const edit = C.canEdit(y),
    today = C.data().attendance[y.id + "_" + ui.date] || {};
  const month = monthFilter(
      "att",
      att.map((a) => a.date),
    ),
    list = att.filter(
      (a) =>
        month.match(a.date) &&
        (!a.confession || a.behavior || FIELDS.some(([k]) => a[k])),
    );
  $("#pane").innerHTML =
    `<div class="card"><h3>تسجيل يوم</h3>${dateInput()}${toggles(y, ui.date)}${edit ? `<label>ملاحظات السلوك<input id="behavior" value="${esc(today.behavior)}"></label>` : ""}</div>
      <div class="card">${month.html}${
        list.length
          ? table(
              ["التاريخ", ...FIELDS.map((f) => f[1]), "ملاحظات"],
              list
                .map(
                  (a) =>
                    `<tr><th>${niceDate(a.date)}</th>${FIELDS.map(([k]) => `<td>${mark(a[k])}</td>`).join("")}<td class="wrap">${esc(a.behavior)}</td></tr>`,
                )
                .join(""),
              `<tr><th>الإجمالي</th>${FIELDS.map(([k]) => `<td>${list.filter((a) => a[k]).length}</td>`).join("")}<td></td></tr>`,
            )
          : empty("مفيش حضور مسجل في الفترة دي", "check")
      }</div>`;
  bindDate();
  bindToggles();
  const beh = $("#behavior");
  if (beh)
    beh.onchange = () =>
      C.op("attendance.set", {
        youth_id: y.id,
        date: ui.date,
        behavior: beh.value,
      });
}
