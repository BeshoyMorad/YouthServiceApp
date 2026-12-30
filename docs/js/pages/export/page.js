import { $, esc, main } from "../../shared/dom.js";
import { C } from "../../core/index.js";
import { build, byName, defaultFrom, servants } from "./reports.js";
import { csv, download } from "./files.js";
import { empty, table } from "../../ui/components.js";
import { go, route } from "../../shared/nav.js";
import { icon } from "../../shared/icons.js";
import { niceDate } from "../../shared/format.js";
import { opt } from "../../shared/forms.js";
import { setDirty, ui } from "../../shared/state.js";
import { toast } from "../../ui/feedback.js";

const KINDS = [
  ["youth", "ولد معين"],
  ["grade", "مرحلة معينة"],
  ["all", "كل المخدومين"],
  ["servant", "خادم معين"],
  ["servants", "كل الخدام"],
];

const choices = (kind) =>
  kind === "youth"
    ? [...C.youth()].sort(byName).map((y) => [y.id, `${y.name} · ${y.grade}`])
    : kind === "grade"
      ? C.GRADES.map((g) => [g, g])
      : kind === "servant"
        ? servants().map((u) => [u.id, u.name])
        : null;

export function exportView(arg) {
  if (!C.isAdmin()) return go("#/home");
  if (arg && arg !== ui.exportArg) {
    ui.exportArg = arg;
    ui.kind = arg.startsWith("s-") ? "servant" : "youth";
    ui.pick = arg.slice(2);
  }
  ui.kind = ui.kind || "all";
  ui.from = ui.from || defaultFrom();
  ui.to = ui.to || C.ymd();
  const list = choices(ui.kind);
  if (list && !list.some(([v]) => v === ui.pick)) ui.pick = list[0]?.[0] || "";
  const report = build(ui.kind, ui.pick);
  const period = `من ${niceDate(ui.from)} إلى ${niceDate(ui.to)}`;
  main.innerHTML = `<div class="card noprint"><label>التقرير<select id="kind">${KINDS.map(([v, l]) => opt(v, l, ui.kind)).join("")}</select></label>
        ${list ? `<label>اختار<select id="pick">${list.map(([v, l]) => opt(v, l, ui.pick)).join("")}</select></label>` : ""}
        <div class="pair"><label class="grow">من<input type="date" id="from" value="${ui.from}"></label><label class="grow">إلى<input type="date" id="to" value="${ui.to}"></label></div>
        <div class="pair"><button class="btn" id="pdf">${icon("doc")} PDF</button><button class="btn success" id="excel">${icon("doc")} Excel</button></div></div>
      ${report ? `<div class="print-head"><h2>${esc(report.name)}</h2><p>خدمة ثانوي · ${period}</p></div>${report.parts.map((p) => `<h3>${esc(p.title)}</h3>${p.rows.length ? table(p.head.map(esc), p.rows.map((r) => `<tr>${r.map((v, i) => (i ? `<td>${esc(v)}</td>` : `<th>${esc(v)}</th>`)).join("")}</tr>`).join("")) : '<p class="muted">مفيش بيانات</p>'}`).join("")}` : empty("مفيش بيانات", "doc")}`;
  for (const [id, key] of [
    ["kind", "kind"],
    ["pick", "pick"],
    ["from", "from"],
    ["to", "to"],
  ]) {
    const el = $("#" + id);
    if (el)
      el.onchange = () => {
        ui[key] = el.value;
        setDirty(false);
        el.blur();
        route();
      };
  }
  if (report) {
    const file = `تقرير ${report.name} ${ui.to}`.replace(
      /[^\p{L}\p{N} ._-]/gu,
      " ",
    );
    $("#pdf").onclick = () => {
      const title = document.title;
      document.title = file;
      window.print();
      document.title = title;
    };
    $("#excel").onclick = () =>
      download(
        file + ".csv",
        csv(`${report.name} · ${period}`, report.parts),
      ).catch(() => toast("معرفناش نطلع الملف", "bad"));
  }
}
