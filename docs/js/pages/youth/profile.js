import { $, enc, esc, main } from "../../shared/dom.js";
import { C } from "../../core/index.js";
import { attendancePane } from "./tabs/attendance.js";
import {
  avatar,
  bindMonth,
  empty,
  onSeg,
  segmented,
  stat,
} from "../../ui/components.js";
import { confessionPane } from "./tabs/confession.js";
import { contact } from "../../ui/contact.js";
import { icon } from "../../shared/icons.js";
import { infoPane } from "./tabs/info.js";
import { msgButton } from "../../features/messages.js";
import { niceDate, thisMonth } from "../../shared/format.js";
import { pointsPane } from "./tabs/points.js";
import { privatePane } from "./tabs/private.js";
import { route } from "../../shared/nav.js";
import { rows } from "../../shared/data.js";
import { setDirty, ui } from "../../shared/state.js";
import { showQr } from "../../ui/qr.js";
import { visitsPane } from "./tabs/visits.js";

export function youthView(id) {
  const y = C.data().youth[id];
  if (!y || y.deleted) {
    main.innerHTML = empty(
      "المخدوم غير موجود على الجهاز ده. اعمل مزامنة وجرب تاني.",
    );
    return;
  }
  const edit = C.canEdit(y);
  const att = rows("attendance")
    .filter((a) => a.youth_id === id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const last = C.lastMeeting(id);
  const monthMeet = att.filter(
    (a) => a.meeting && a.date.startsWith(thisMonth()),
  ).length;
  const monthDays = new Set(
    rows("attendance")
      .filter((a) => a.meeting && a.date.startsWith(thisMonth()))
      .map((a) => a.date),
  ).size;
  main.innerHTML = `<div class="profile">${avatar(y, "lg")}<h2>${esc(y.name)}</h2><p>${esc(y.grade)} · الخادم: ${esc(y.servant_id ? C.userName(y.servant_id) : "غير محدد")}</p>
        <div class="actions">${contact(y.phone)}<button class="round" id="qr" aria-label="عرض QR">${icon("qr")}</button>${edit ? `<a class="round" href="#/edit/${enc(id)}" aria-label="تعديل">${icon("edit")}</a>` : ""}</div>
        <div class="actions">${C.isAdmin() ? `<a class="btn ghost" href="#/export/y-${enc(id)}">${icon("doc")} تقرير</a>` : ""}${msgButton("absent", id, "رسالة افتقاد")}${y.birthdate ? msgButton("birthday", id, "تهنئة") : ""}</div></div>
      <div class="stats three">${stat(`<span class="big">${C.balance(id)}</span>`, "النقط", "star", "amber")}${stat(`${monthMeet}/${monthDays}`, "اجتماع الشهر", "check", "green")}${stat(last ? niceDate(last).replace(/ \d{4}$/, "") : "—", "آخر حضور", "bell", "blue")}</div>
      ${y.illnesses ? `<div class="warn-box">${icon("alert")}<span><b>أمراض / حالة صحية:</b> ${esc(y.illnesses)}</span></div>` : ""}
      ${segmented(
        "ytab",
        [
          ["attendance", "الحضور"],
          ["points", "النقط"],
          ["visits", "الافتقاد"],
          ["confession", "الاعتراف"],
          ...(C.canPrivate(y) ? [["private", "متابعة خاصة"]] : []),
          ["info", "البيانات"],
        ],
        ui.ytab,
      )}<div id="pane"></div>`;
  $("#qr").onclick = () => showQr(y);
  onSeg("ytab", (v) => {
    ui.ytab = v;
    setDirty(false);
    route();
  });
  if (ui.ytab === "private" && !C.canPrivate(y)) ui.ytab = "attendance";
  ({
    attendance: attendancePane,
    points: pointsPane,
    visits: visitsPane,
    confession: confessionPane,
    private: privatePane,
    info: infoPane,
  })[ui.ytab](y, att);
  bindMonth();
}
