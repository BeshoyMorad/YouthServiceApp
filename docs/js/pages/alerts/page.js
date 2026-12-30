import { C } from "../../core/index.js";
import { alerts } from "./alerts.js";
import { empty, onSeg, segmented } from "../../ui/components.js";
import { main } from "../../shared/dom.js";
import { noteCard } from "../../ui/note-card.js";
import { route } from "../../shared/nav.js";
import { ui } from "../../shared/state.js";

export function alertsView() {
  const all = alerts(),
    list = all.filter((a) => ui.filter === "all" || a.type === ui.filter);
  const count = (t) => all.filter((a) => t === "all" || a.type === t).length;
  main.innerHTML = `${segmented(
    "filter",
    [
      ["all", "الكل"],
      ["absent", "الغياب"],
      ["birthday", "أعياد"],
      ...(C.isAdmin() ? [["report", "التقارير"]] : []),
      ["sync", "المزامنة"],
    ].map(([k, l]) => [k, `${l} <i>${count(k)}</i>`]),
    ui.filter,
  )}
      <div class="grid">${list.map(noteCard).join("")}</div>${list.length ? "" : empty("مفيش تنبيهات 👌", "bell")}`;
  onSeg("filter", (v) => {
    ui.filter = v;
    route();
  });
}
