import { $, esc } from "../../shared/dom.js";
import { C } from "../../core/index.js";
import { norm } from "../../shared/format.js";
import { onSeg, segmented } from "../../ui/components.js";
import { route } from "../../shared/nav.js";
import { ui } from "../../shared/state.js";

export function filtered() {
  const me = C.me,
    q = norm(ui.search);
  return C.youth()
    .filter((y) =>
      ui.tab === "mine"
        ? y.servant_id === me.id
        : ui.tab === "grade"
          ? y.grade === me.grade
          : !ui.grade || y.grade === ui.grade,
    )
    .filter(
      (y) => !q || norm(y.name).includes(q) || (y.phone || "").includes(q),
    );
}

export const scopeTabs = () => {
  // الخادم من غير أولاد متعينين يبدأ من "الكل"
  if (ui.tab === "mine" && !C.youth().some((y) => y.servant_id === C.me.id))
    ui.tab = "all";
  if (ui.tab === "grade" && !C.me.grade) ui.tab = "all";
  return (
    segmented(
      "tab",
      [
        ["mine", "أولادي"],
        ...(C.me.grade ? [["grade", "مرحلتي"]] : []),
        ["all", "الكل"],
      ],
      ui.tab,
    ) +
    (ui.tab === "all"
      ? `<div class="chips">${[["", "كل المراحل"], ...C.GRADES.map((g) => [g, g])].map(([k, l]) => `<button type="button" data-grade="${k}" class="${ui.grade === k ? "on" : ""}">${l}</button>`).join("")}</div>`
      : "")
  );
};

export const searchBox = () =>
  `<input id="search" type="search" placeholder="🔍 بحث بالاسم أو التليفون" value="${esc(ui.search)}">`;

export function bindFilters(redraw) {
  onSeg("tab", (v) => {
    ui.tab = v;
    route();
  });
  onSeg("grade", (v) => {
    ui.grade = v;
    route();
  });
  $("#search").oninput = (e) => {
    ui.search = e.target.value;
    redraw();
  };
}
