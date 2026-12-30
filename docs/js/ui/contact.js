import { esc } from "../shared/dom.js";
import { icon } from "../shared/icons.js";

export const wa = (n) => {
  const d = String(n).replace(/\D/g, "");
  return "https://wa.me/" + (d.startsWith("0") ? "2" + d : d);
};

export const contact = (n) =>
  n
    ? `<a class="round" href="tel:${esc(n)}" aria-label="اتصال">${icon("phone")}</a><a class="round green" href="${wa(n)}" target="_blank" rel="noopener" aria-label="واتساب">${icon("chat")}</a>`
    : "";
