import { contact } from "./contact.js";
import { esc } from "../shared/dom.js";
import { icon } from "../shared/icons.js";
import { msgButton } from "../features/messages.js";

export const noteCard = (a) =>
  `<div class="note ${a.level}"><a class="note-main" href="${a.href}"><span class="note-ic">${icon(a.ic)}</span><span class="grow"><b>${esc(a.title)}</b><small>${esc(a.text)}</small>${a.sub ? `<span class="badge">${esc(a.sub)}</span>` : ""}</span></a>${a.phone ? `<span class="note-actions">${a.yid ? `<a class="round" href="tel:${esc(a.phone)}" aria-label="اتصال">${icon("phone")}</a>${msgButton(a.type, a.yid)}` : contact(a.phone)}</span>` : ""}</div>`;
