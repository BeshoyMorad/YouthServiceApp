import { C } from "../../core/index.js";
import { activity, money, paid, participants, youthName } from "./shared.js";
import { avatar, empty, onSeg, segmented, stat } from "../../ui/components.js";
import { enc, esc, main } from "../../shared/dom.js";
import { go, route } from "../../shared/nav.js";
import { icon } from "../../shared/icons.js";
import { niceDate } from "../../shared/format.js";
import { ui } from "../../shared/state.js";

export function activityView(id) {
  const a = activity(id);
  if (!a) return go("#/activities");
  const ps = participants(id).sort((x, y) =>
    youthName(x.youth_id).localeCompare(youthName(y.youth_id), "ar"),
  );
  const total = ps.reduce((s, p) => s + paid(id, p.youth_id), 0);
  const shown = ps.filter(
    (p) =>
      ui.pay === "all" ||
      paid(id, p.youth_id) >= a.price === (ui.pay === "done"),
  );
  main.innerHTML = `<div class="profile"><h2>${esc(a.name)}</h2><p>${esc(a.type)} · ${niceDate(a.date)} · ${money(a.price)}${a.installments ? " · بالتقسيط" : ""}</p>
        <p class="muted">المطلوب من ${niceDate(a.eval_from)}: قداسات ${a.liturgy_pct}% · اجتماعات ${a.meeting_pct}%</p>
        <div class="actions"><a class="btn" href="#/check/${enc(id)}">${icon("scan")} فحص وإضافة</a>${C.isAdmin() ? `<a class="btn ghost" href="#/actform/${enc(id)}">${icon("edit")} تعديل</a>` : ""}</div></div>
      <div class="stats three">${stat(ps.length, "مشترك", "users", "blue")}${stat(money(total), "اتدفع", "check", "green")}${stat(money(Math.max(0, ps.length * a.price - total)), "الباقي", "alert", "amber")}</div>
      ${segmented(
        "pay",
        [
          ["all", "الكل"],
          ["left", "لسه عليه"],
          ["done", "خالص"],
        ],
        ui.pay,
      )}
      <div class="grid">${shown
        .map((p) => {
          const y = C.data().youth[p.youth_id],
            done = paid(id, y.id),
            left = a.price - done;
          const notes = [
            y.grade,
            p.exception_reason && "استثناء: " + p.exception_reason,
            y.illnesses && "⚠ " + y.illnesses,
          ]
            .filter(Boolean)
            .join(" · ");
          return `<a class="row" href="#/participant/${enc(p.id)}">${avatar(y, "sm")}<span class="grow"><b>${esc(y.name)}</b><small>${esc(notes)}</small></span><span class="badge ${left <= 0 ? "ok" : done ? "gold" : "bad"}">${left <= 0 ? "خالص" : "باقي " + money(left)}</span></a>`;
        })
        .join("")}</div>${shown.length ? "" : empty("مفيش حد هنا", "users")}`;
  onSeg("pay", (v) => {
    ui.pay = v;
    route();
  });
}
