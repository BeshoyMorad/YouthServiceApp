import { $, enc, esc, main } from "../../shared/dom.js";
import { C } from "../../core/index.js";
import {
  COLS,
  hadMeeting,
  reasons,
  reportCell,
  reportOf,
  reportsOf,
} from "./shared.js";
import { bindMonth, empty, monthFilter, table } from "../../ui/components.js";
import { formData } from "../../shared/forms.js";
import { go } from "../../shared/nav.js";
import { icon } from "../../shared/icons.js";
import { msgButton } from "../../features/messages.js";
import { niceDate, weekStart } from "../../shared/format.js";
import { setDirty, ui } from "../../shared/state.js";
import { toast } from "../../ui/feedback.js";

export function reportView(uid) {
  const u = C.isAdmin() && C.data().users.find((x) => x.id === uid);
  if (!u) return go(C.isAdmin() ? "#/reports" : "#/home");
  const ws = ui.week || weekStart(),
    r = reportOf(u.id, ws) || {};
  const had = r.week_start ? r.had_servants_meeting : hadMeeting(ws);
  const history = reportsOf(u.id);
  const month = monthFilter(
    "rep",
    history.map((x) => x.week_start),
  );
  const list = history.filter((x) => month.match(x.week_start));
  const box = (k, l) =>
    `<label class="check"><input type="checkbox" name="${k}" ${r[k] ? "checked" : ""}><span>${l}</span></label>`;
  main.innerHTML = `<div class="actions"><a class="btn ghost" href="#/export/s-${enc(u.id)}">${icon("doc")} تقرير</a>${u.phone ? msgButton("servant", u.id, "رسالة واتساب") : ""}</div><form class="card" id="report"><h3>${esc(u.name)} · أسبوع ${niceDate(ws)}</h3>
        <div class="checks">${box("prepared_lesson", "حضّر الدرس")}${box("meeting", "حضر الخدمة")}${box("liturgy", "حضر القداس")}${box("communion", "اتناول")}</div>
        <label class="check"><input type="checkbox" name="had_servants_meeting" ${had ? "checked" : ""}><span>الأسبوع ده فيه اجتماع خدام</span></label>
        <div id="sm">${box("servants_meeting", "حضر اجتماع الخدام")}<label>ما جاش اجتماع الخدام ليه؟<input name="meeting_absence_reason" maxlength="300" value="${esc(r.meeting_absence_reason)}"></label></div>
        <label>ما جاش الخدمة ليه؟<input name="absence_reason" maxlength="300" value="${esc(r.absence_reason)}"></label>
        <label>ملاحظات<textarea name="notes" rows="2" maxlength="1500">${esc(r.notes)}</textarea></label><button class="btn">حفظ</button></form>
      <div class="card"><h3>التقارير السابقة</h3>${month.html}${list.length ? table(["أسبوع", ...COLS.map((c) => c[1]), "ملاحظات"], list.map((x) => `<tr><th>${niceDate(x.week_start)}</th>${COLS.map(([k]) => `<td>${reportCell(x, k)}</td>`).join("")}<td class="wrap">${esc(reasons(x))}</td></tr>`).join("")) : empty("مفيش تقارير", "doc")}</div>`;
  const form = $("#report"),
    toggle = () => ($("#sm").hidden = !form.had_servants_meeting.checked);
  toggle();
  form.had_servants_meeting.onchange = toggle;
  bindMonth();
  form.onsubmit = async (e) => {
    e.preventDefault();
    const f = formData(form);
    setDirty(false);
    const flags = Object.fromEntries(
      [...COLS.map((c) => c[0]), "had_servants_meeting"].map((k) => [
        k,
        k in f,
      ]),
    );
    if (!flags.had_servants_meeting) flags.servants_meeting = false;
    await C.op("report.save", {
      user_id: u.id,
      week_start: ws,
      notes: f.notes,
      absence_reason: f.absence_reason,
      meeting_absence_reason: flags.had_servants_meeting
        ? f.meeting_absence_reason
        : "",
      ...flags,
    });
    toast("التقرير اتحفظ");
    go("#/reports");
  };
}
