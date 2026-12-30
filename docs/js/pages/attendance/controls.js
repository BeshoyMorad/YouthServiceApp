import { $, $$, esc } from "../../shared/dom.js";
import { C } from "../../core/index.js";
import { FIELDS } from "../../shared/constants.js";
import { route } from "../../shared/nav.js";
import { ui } from "../../shared/state.js";

export const toggles = (y, date) => {
  const a = C.data().attendance[y.id + "_" + date] || {};
  return `<div class="toggles">${FIELDS.map(([k, l]) => `<button type="button" data-y="${esc(y.id)}" data-f="${k}" class="${a[k] ? "on" : ""}" aria-pressed="${!!a[k]}">${l}</button>`).join("")}</div>`;
};

export const bindToggles = () =>
  $$("[data-f]").forEach(
    (b) =>
      (b.onclick = () => {
        const on = !b.classList.contains("on");
        document.activeElement?.blur();
        b.classList.toggle("on", on);
        C.op("attendance.set", {
          youth_id: b.dataset.y,
          date: ui.date,
          [b.dataset.f]: on,
        });
      }),
  );

export const dateInput = () =>
  `<label>التاريخ<input type="date" id="date" value="${ui.date}" max="${C.ymd()}"></label>`;

export const bindDate = () => {
  const d = $("#date");
  if (d)
    d.onchange = (e) => {
      ui.date = e.target.value || C.ymd();
      route();
    };
};
