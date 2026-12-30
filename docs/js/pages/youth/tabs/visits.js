import { $, $$, esc } from "../../../shared/dom.js";
import { C } from "../../../core/index.js";
import { VISITS } from "../../../shared/constants.js";
import { ask, toast } from "../../../ui/feedback.js";
import { empty, monthFilter, table } from "../../../ui/components.js";
import { extended, rows } from "../../../shared/data.js";
import { formData, opt } from "../../../shared/forms.js";
import { icon } from "../../../shared/icons.js";
import { niceDate } from "../../../shared/format.js";
import { setDirty } from "../../../shared/state.js";

export function visitsPane(y) {
  const all = rows("visits")
    .filter((v) => v.youth_id === y.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const month = monthFilter(
      "vis",
      all.map((v) => v.date),
    ),
    list = all.filter((v) => month.match(v.date));
  $("#pane").innerHTML = `${
    C.canEdit(y)
      ? `<form class="card" id="visit"><h3>تسجيل افتقاد</h3><select name="type">${Object.entries(
          VISITS,
        )
          .filter(([k]) => k !== "walk" || extended())
          .map(([k, l]) => opt(k, l, "home"))
          .join(
            "",
          )}</select><input name="notes" placeholder="ملاحظات" maxlength="800"><button class="btn">تسجيل بتاريخ النهارده</button></form>`
      : ""
  }
      <div class="card">${month.html}${
        list.length
          ? table(
              ["التاريخ", "النوع", "ملاحظات", "الخادم", ""],
              list
                .map(
                  (v) =>
                    `<tr><th>${niceDate(v.date)}</th><td><span class="badge">${esc(VISITS[v.type] || VISITS.home)}</span></td><td class="wrap">${esc(v.notes)}</td><td>${esc(C.userName(v.by))}</td><td>${C.isAdmin() || v.by === C.me.id ? `<button class="x" data-delv="${esc(v.id)}" aria-label="مسح">${icon("trash")}</button>` : ""}</td></tr>`,
                )
                .join(""),
            )
          : empty("مفيش افتقاد في الفترة دي", "home")
      }</div>`;
  const vf = $("#visit");
  if (vf)
    vf.onsubmit = (e) => {
      e.preventDefault();
      const f = formData(vf);
      setDirty(false);
      document.activeElement?.blur();
      C.op("visit.add", { id: C.uid(), youth_id: y.id, date: C.ymd(), ...f });
      toast("الافتقاد اتسجل");
    };
  $$("[data-delv]").forEach(
    (b) =>
      (b.onclick = async () =>
        (await ask("مسح الافتقاد", "هتمسح الافتقاد ده؟", "مسح")) &&
        C.op("visit.delete", { id: b.dataset.delv })),
  );
}
