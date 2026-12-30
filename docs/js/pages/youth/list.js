import { $, main } from "../../shared/dom.js";
import { C } from "../../core/index.js";
import { bindFilters, filtered, scopeTabs, searchBox } from "./filters.js";
import { empty, youthRow } from "../../ui/components.js";
import { icon } from "../../shared/icons.js";
import { niceDate } from "../../shared/format.js";
import { opt } from "../../shared/forms.js";
import { ui } from "../../shared/state.js";

export function youthListView() {
  main.innerHTML = `${scopeTabs()}<div class="toolbar">${searchBox()}<select id="sort" aria-label="الترتيب">${opt("name", "بالاسم", ui.sort)}${opt("points", "بالنقط", ui.sort)}${opt("absent", "الأقدم حضوراً", ui.sort)}</select></div><p class="muted" id="count"></p><div class="grid" id="list"></div><a class="fab" href="#/new" aria-label="إضافة مخدوم">${icon("plus")}</a>`;
  const draw = () => {
    const list = filtered(),
      last = {};
    list.forEach((y) => (last[y.id] = C.lastMeeting(y.id)));
    if (ui.sort === "points")
      list.sort((a, b) => C.balance(b.id) - C.balance(a.id));
    if (ui.sort === "absent")
      list.sort((a, b) => last[a.id].localeCompare(last[b.id]));
    $("#count").textContent = `${list.length} مخدوم`;
    $("#list").innerHTML =
      list
        .map((y) =>
          youthRow(
            y,
            `${y.grade} · ${last[y.id] ? "آخر اجتماع " + niceDate(last[y.id]) : "لم يحضر بعد"}`,
          ),
        )
        .join("") || empty("لا يوجد مخدومين");
  };
  $("#sort").onchange = (e) => {
    ui.sort = e.target.value;
    draw();
  };
  draw();
  bindFilters(draw);
}
