import { C } from "../../core/index.js";
import { empty } from "../../ui/components.js";
import { enc, esc, main } from "../../shared/dom.js";
import { icon } from "../../shared/icons.js";
import { money, paid, participants } from "./shared.js";
import { niceDate } from "../../shared/format.js";
import { rows } from "../../shared/data.js";

export function activitiesView() {
  const list = rows("activities").sort((a, b) => b.date.localeCompare(a.date));
  main.innerHTML = `${C.isAdmin() ? `<a class="btn" href="#/actform">${icon("plus")} نشاط جديد</a>` : ""}<div class="grid">${list
    .map((a) => {
      const ps = participants(a.id),
        total = ps.reduce((s, p) => s + paid(a.id, p.youth_id), 0);
      return `<a class="row" href="#/activity/${enc(a.id)}"><span class="grow"><b>${esc(a.name)}</b><small>${esc(a.type)} · ${niceDate(a.date)} · ${money(a.price)}</small></span><span class="badge">${ps.length} مشترك</span><span class="badge ok">${money(total)}</span></a>`;
    })
    .join("")}</div>${list.length ? "" : empty("مفيش أنشطة لسه", "flag")}`;
}
