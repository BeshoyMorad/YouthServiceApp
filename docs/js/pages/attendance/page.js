import { $, enc, esc, main } from "../../shared/dom.js";
import { C } from "../../core/index.js";
import { FIELDS } from "../../shared/constants.js";
import {
  avatar,
  bindMonth,
  empty,
  monthFilter,
  onSeg,
  segmented,
  table,
} from "../../ui/components.js";
import { bindDate, bindToggles, dateInput, toggles } from "./controls.js";
import {
  bindFilters,
  filtered,
  scopeTabs,
  searchBox,
} from "../youth/filters.js";
import { monthName } from "../../shared/format.js";
import { route } from "../../shared/nav.js";
import { rows } from "../../shared/data.js";
import { ui } from "../../shared/state.js";

export function attendanceView() {
  const marking = ui.atab === "mark";
  const att = rows("attendance");
  const month = monthFilter(
    "log",
    att.map((a) => a.date),
    false,
  );
  main.innerHTML = `${segmented(
    "atab",
    [
      ["mark", "تسجيل الحضور"],
      ["log", "سجل الشهر"],
    ],
    ui.atab,
  )}<div class="filters">${marking ? dateInput() : month.html}</div>${scopeTabs()}${searchBox()}<div id="list"></div>`;
  const draw = () => {
    const list = filtered();
    if (!list.length) return ($("#list").innerHTML = empty("لا يوجد مخدومين"));
    if (marking) {
      const present = list.filter(
        (y) => C.data().attendance[y.id + "_" + ui.date]?.meeting,
      ).length;
      $("#list").innerHTML =
        `<p class="muted">حضر الاجتماع ${present} من ${list.length} · كل ضغطة بتتحفظ لوحدها</p><div class="grid">${list.map((y) => `<div class="card"><a class="card-head" href="#/youth/${enc(y.id)}">${avatar(y, "sm")}<span class="grow"><b>${esc(y.name)}</b><small>${esc(y.grade)}</small></span></a>${toggles(y, ui.date)}</div>`).join("")}</div>`;
      return bindToggles();
    }
    const inMonth = att.filter((a) => month.match(a.date));
    const days = new Set(inMonth.filter((a) => a.meeting).map((a) => a.date))
      .size;
    $("#list").innerHTML =
      `<p class="muted">أيام الاجتماع المسجلة في ${monthName(month.value)}: ${days}</p>` +
      table(
        ["المخدوم", ...FIELDS.map((f) => f[1])],
        list
          .map((y) => {
            const mine = inMonth.filter((a) => a.youth_id === y.id);
            return `<tr><th><a href="#/youth/${enc(y.id)}">${esc(y.name)}</a></th>${FIELDS.map(([k]) => `<td>${mine.filter((a) => a[k]).length}</td>`).join("")}</tr>`;
          })
          .join(""),
      );
  };
  onSeg("atab", (v) => {
    ui.atab = v;
    route();
  });
  draw();
  bindDate();
  bindMonth();
  bindFilters(draw);
}
