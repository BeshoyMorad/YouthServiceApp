import { $$, enc, esc } from "../shared/dom.js";
import { C } from "../core/index.js";
import { icon } from "../shared/icons.js";
import { monthName, thisMonth } from "../shared/format.js";
import { opt } from "../shared/forms.js";
import { route } from "../shared/nav.js";
import { ui } from "../shared/state.js";

export const avatar = (y, cls = "") =>
  /^data:image\//.test(y.photo || "")
    ? `<img class="avatar ${cls}" src="${esc(y.photo)}" alt="">`
    : `<span class="avatar ${cls} c${C.GRADES.indexOf(y.grade) + 1}">${esc(y.name.trim()[0] || "؟")}</span>`;

export const youthRow = (
  y,
  sub,
  extra = `<span class="badge gold">${icon("star")}${C.balance(y.id)}</span>`,
) =>
  `<a class="row" href="#/youth/${enc(y.id)}">${avatar(y)}<span class="grow"><b>${esc(y.name)}</b><small>${esc(sub ?? y.grade)}</small></span>${extra}</a>`;

export const empty = (text, ic = "users") =>
  `<div class="empty">${icon(ic)}<p>${esc(text)}</p></div>`;

export const section = (title, link, label = "عرض الكل") =>
  `<div class="section"><h3>${esc(title)}</h3>${link ? `<a href="${link}">${label}</a>` : ""}</div>`;

export const segmented = (name, items, current) =>
  `<div class="seg">${items.map(([k, l]) => `<button type="button" data-${name}="${k}" class="${current === k ? "on" : ""}">${l}</button>`).join("")}</div>`;

export const onSeg = (name, fn) =>
  $$(`[data-${name}]`).forEach((b) => (b.onclick = () => fn(b.dataset[name])));

export const stat = (value, label, ic, color, href) =>
  `<a class="stat ${color}" ${href ? `href="${href}"` : ""}>${icon(ic)}<b>${value}</b><small>${label}</small></a>`;

export const table = (head, body, foot = "") =>
  `<div class="table-wrap"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${body}</tbody>${foot ? `<tfoot>${foot}</tfoot>` : ""}</table></div>`;

export const mark = (v) =>
  v ? '<span class="yes">✓</span>' : '<span class="no">–</span>';

/* فلتر الشهور: القيمة الافتراضية الشهر الحالي، و all يعني كل الشهور */
export function monthFilter(key, dates, allowAll = true) {
  const months = [...new Set([thisMonth(), ...dates.map((d) => d.slice(0, 7))])]
    .sort()
    .reverse();
  let cur = ui.month[key] || thisMonth();
  if (!months.includes(cur) && !(allowAll && cur === "all")) cur = thisMonth();
  return {
    value: cur,
    match: (d) => cur === "all" || d.startsWith(cur),
    html: `<label class="month">الشهر<select data-month="${key}">${allowAll ? opt("all", "كل الشهور", cur) : ""}${months.map((m) => opt(m, monthName(m), cur)).join("")}</select></label>`,
  };
}

export const bindMonth = () =>
  $$("[data-month]").forEach(
    (s) =>
      (s.onchange = () => {
        ui.month[s.dataset.month] = s.value;
        route();
      }),
  );
