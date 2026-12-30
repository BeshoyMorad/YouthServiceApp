import { $, enc, esc, main } from "../../shared/dom.js";
import { C } from "../../core/index.js";
import {
  COLS,
  activeServants,
  reasons,
  reportCell,
  reportOf,
} from "./shared.js";
import { asDate, weekStart } from "../../shared/format.js";
import { go, route } from "../../shared/nav.js";
import { icon } from "../../shared/icons.js";
import { table } from "../../ui/components.js";
import { ui } from "../../shared/state.js";

export function reportsView() {
  if (!C.isAdmin()) return go("#/home");
  const ws = ui.week || weekStart(),
    list = activeServants();
  const done = list.filter((u) => reportOf(u.id, ws)).length;
  main.innerHTML = `<label>الأسبوع (من السبت)<input type="date" id="week" value="${ws}"></label><p class="muted">اتسجل ${done} من ${list.length} · اضغط على الاسم لتسجيل التقرير</p>${table(
    ["الخادم", ...COLS.map((c) => c[1]), "ملاحظات"],
    list
      .map((u) => {
        const r = reportOf(u.id, ws);
        return `<tr><th><a href="#/report/${enc(u.id)}">${esc(u.name)}</a><small>${u.role === "admin" ? "أمين" : esc(u.grade)}</small></th>${r ? COLS.map(([k]) => `<td>${reportCell(r, k)}</td>`).join("") + `<td class="wrap">${esc(reasons(r))}</td>` : `<td colspan="${COLS.length + 1}"><a class="badge bad" href="#/report/${enc(u.id)}">سجّل التقرير</a></td>`}</tr>`;
      })
      .join(""),
  )}<a class="btn ghost" href="#/absent">${icon("alert")} المتغيبين من الخدام</a>`;
  $("#week").onchange = (e) => {
    ui.week = weekStart(asDate(e.target.value || weekStart()));
    route();
  };
}
