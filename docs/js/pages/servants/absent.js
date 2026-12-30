import { C } from "../../core/index.js";
import { avatar, section } from "../../ui/components.js";
import { enc, esc, main } from "../../shared/dom.js";
import { followUp } from "./shared.js";
import { go } from "../../shared/nav.js";
import { servantActions } from "../../features/messages.js";

export function absentView() {
  if (!C.isAdmin()) return go("#/home");
  const f = followUp();
  const group = (title, list, level) =>
    section(`${title} (${list.length})`) +
    (list.length
      ? `<div class="grid">${list.map(({ u, text }) => `<div class="note ${level}"><a class="note-main" href="#/report/${enc(u.id)}">${avatar({ name: u.name, grade: u.grade }, "sm")}<span class="grow"><b>${esc(u.name)}</b><small>${esc(text)}</small></span></a>${servantActions(u)}</div>`).join("")}</div>`
      : '<p class="muted">مفيش</p>');
  main.innerHTML =
    group("غياب الخدمة أو القداس", f.service, "red") +
    group("غياب اجتماع الخدام", f.meeting, "amber") +
    group("مفتقدش من مدة", f.visits, "amber") +
    group("ما حضرش الدرس من مدة", f.prep, "amber");
}
