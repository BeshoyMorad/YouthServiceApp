/* تقارير الخدام ومتابعتهم — لأمين الخدمة فقط */
(function () {
  const U = window.UI;
  const { C, $, main, ui, esc, enc, icon, empty, section, table, mark, opt, rows, niceDate, asDate, weekStart, formData, toast, monthFilter, bindMonth, go, avatar } = U;
  const WEEKS = 2; // "من مدة" في متابعة الخدام
  const COLS = [["prepared_lesson", "التحضير"], ["meeting", "الخدمة"], ["liturgy", "القداس"], ["communion", "التناول"], ["servants_meeting", "اجتماع الخدام"]];
  const cell = (r, k) => (k === "servants_meeting" && !r.had_servants_meeting ? '<span class="no">لا يوجد</span>' : mark(r[k]));
  const reportOf = (uid, ws) => C.data().reports[uid + "_" + ws];
  const reportsOf = (uid) => rows("reports").filter((r) => r.user_id === uid).sort((a, b) => b.week_start.localeCompare(a.week_start));
  const activeServants = () => C.data().users.filter((u) => u.active !== false).sort((a, b) => a.name.localeCompare(b.name, "ar"));
  const addDays = (d, n) => C.ymd(new Date(asDate(d).getTime() + n * 864e5));
  const reasons = (r) => [r.absence_reason && "الخدمة: " + r.absence_reason, r.meeting_absence_reason && "اجتماع الخدام: " + r.meeting_absence_reason, r.notes].filter(Boolean).join(" · ");

  /* اجتماع الخدام كل أسبوعين: الافتراضي من تقارير نفس الأسبوع، أو بالتبادل مع آخر اجتماع متسجل */
  function hadMeeting(ws) {
    const same = rows("reports").filter((r) => r.week_start === ws);
    if (same.length) return same.some((r) => r.had_servants_meeting);
    const held = rows("reports").filter((r) => r.had_servants_meeting && r.week_start < ws).map((r) => r.week_start).sort().pop();
    return held ? Math.round((asDate(ws) - asDate(held)) / (7 * 864e5)) % 2 === 0 : true;
  }

  /* الخدام اللي محتاجين متابعة */
  function followUp() {
    const since = addDays(weekStart(), -7 * (WEEKS - 1));
    const visitLimit = C.ymd(new Date(Date.now() - WEEKS * 7 * 864e5));
    const out = { service: [], meeting: [], prep: [], visits: [] };
    activeServants().forEach((u) => {
      const recent = reportsOf(u.id).filter((r) => r.week_start >= since);
      const last = recent[0];
      if (last && (!last.meeting || !last.liturgy))
        out.service.push({ u, text: `${[!last.meeting && "الخدمة", !last.liturgy && "القداس"].filter(Boolean).join(" و")} · أسبوع ${niceDate(last.week_start)}${last.absence_reason ? " · " + last.absence_reason : ""}` });
      const m = recent.find((r) => r.had_servants_meeting);
      if (m && !m.servants_meeting) out.meeting.push({ u, text: `أسبوع ${niceDate(m.week_start)}${m.meeting_absence_reason ? " · " + m.meeting_absence_reason : ""}` });
      if (recent.length && !recent.some((r) => r.prepared_lesson)) out.prep.push({ u, text: `ما حضرش الدرس من ${WEEKS === 2 ? "أسبوعين" : WEEKS + " أسابيع"}` });
      const mine = C.youth().filter((y) => y.servant_id === u.id);
      const lastVisit = rows("visits").filter((v) => v.by === u.id).map((v) => v.date).sort().pop();
      if (mine.length && (!lastVisit || lastVisit < visitLimit)) out.visits.push({ u, text: lastVisit ? `آخر افتقاد ${niceDate(lastVisit)}` : "لم يسجل أي افتقاد" });
    });
    return out;
  }

  function absentView() {
    if (!C.isAdmin()) return go("#/home");
    const f = followUp();
    const group = (title, list, level) =>
      section(`${title} (${list.length})`) +
      (list.length
        ? `<div class="grid">${list.map(({ u, text }) => `<div class="note ${level}"><a class="note-main" href="#/report/${enc(u.id)}">${avatar({ name: u.name, grade: u.grade }, "sm")}<span class="grow"><b>${esc(u.name)}</b><small>${esc(text)}</small></span></a>${U.servantActions(u)}</div>`).join("")}</div>`
        : '<p class="muted">مفيش</p>');
    main.innerHTML = group("غياب الخدمة أو القداس", f.service, "red") + group("غياب اجتماع الخدام", f.meeting, "amber") + group("مفتقدش من مدة", f.visits, "amber") + group("ما حضرش الدرس من مدة", f.prep, "amber");
  }

  function reportView(uid) {
    const u = C.isAdmin() && C.data().users.find((x) => x.id === uid);
    if (!u) return go(C.isAdmin() ? "#/reports" : "#/home");
    const ws = ui.week || weekStart(), r = reportOf(u.id, ws) || {};
    const had = r.week_start ? r.had_servants_meeting : hadMeeting(ws);
    const history = reportsOf(u.id);
    const month = monthFilter("rep", history.map((x) => x.week_start));
    const list = history.filter((x) => month.match(x.week_start));
    const box = (k, l) => `<label class="check"><input type="checkbox" name="${k}" ${r[k] ? "checked" : ""}><span>${l}</span></label>`;
    main.innerHTML = `<div class="actions"><a class="btn ghost" href="#/export/s-${enc(u.id)}">${icon("doc")} تقرير</a>${u.phone ? U.msgButton("servant", u.id, "رسالة واتساب") : ""}</div><form class="card" id="report"><h3>${esc(u.name)} · أسبوع ${niceDate(ws)}</h3>
        <div class="checks">${box("prepared_lesson", "حضّر الدرس")}${box("meeting", "حضر الخدمة")}${box("liturgy", "حضر القداس")}${box("communion", "اتناول")}</div>
        <label class="check"><input type="checkbox" name="had_servants_meeting" ${had ? "checked" : ""}><span>الأسبوع ده فيه اجتماع خدام</span></label>
        <div id="sm">${box("servants_meeting", "حضر اجتماع الخدام")}<label>ما جاش اجتماع الخدام ليه؟<input name="meeting_absence_reason" maxlength="300" value="${esc(r.meeting_absence_reason)}"></label></div>
        <label>ما جاش الخدمة ليه؟<input name="absence_reason" maxlength="300" value="${esc(r.absence_reason)}"></label>
        <label>ملاحظات<textarea name="notes" rows="2" maxlength="1500">${esc(r.notes)}</textarea></label><button class="btn">حفظ</button></form>
      <div class="card"><h3>التقارير السابقة</h3>${month.html}${list.length ? table(["أسبوع", ...COLS.map((c) => c[1]), "ملاحظات"], list.map((x) => `<tr><th>${niceDate(x.week_start)}</th>${COLS.map(([k]) => `<td>${cell(x, k)}</td>`).join("")}<td class="wrap">${esc(reasons(x))}</td></tr>`).join("")) : empty("مفيش تقارير", "doc")}</div>`;
    const form = $("#report"), toggle = () => ($("#sm").hidden = !form.had_servants_meeting.checked);
    toggle();
    form.had_servants_meeting.onchange = toggle;
    bindMonth();
    form.onsubmit = async (e) => {
      e.preventDefault();
      const f = formData(form);
      U.setDirty(false);
      const flags = Object.fromEntries([...COLS.map((c) => c[0]), "had_servants_meeting"].map((k) => [k, k in f]));
      if (!flags.had_servants_meeting) flags.servants_meeting = false;
      await C.op("report.save", { user_id: u.id, week_start: ws, notes: f.notes, absence_reason: f.absence_reason, meeting_absence_reason: flags.had_servants_meeting ? f.meeting_absence_reason : "", ...flags });
      toast("التقرير اتحفظ");
      go("#/reports");
    };
  }

  function reportsView() {
    if (!C.isAdmin()) return go("#/home");
    const ws = ui.week || weekStart(), list = activeServants();
    const done = list.filter((u) => reportOf(u.id, ws)).length;
    main.innerHTML = `<label>الأسبوع (من السبت)<input type="date" id="week" value="${ws}"></label><p class="muted">اتسجل ${done} من ${list.length} · اضغط على الاسم لتسجيل التقرير</p>${table(
      ["الخادم", ...COLS.map((c) => c[1]), "ملاحظات"],
      list.map((u) => {
        const r = reportOf(u.id, ws);
        return `<tr><th><a href="#/report/${enc(u.id)}">${esc(u.name)}</a><small>${u.role === "admin" ? "أمين" : esc(u.grade)}</small></th>${r ? COLS.map(([k]) => `<td>${cell(r, k)}</td>`).join("") + `<td class="wrap">${esc(reasons(r))}</td>` : `<td colspan="${COLS.length + 1}"><a class="badge bad" href="#/report/${enc(u.id)}">سجّل التقرير</a></td>`}</tr>`;
      }).join(""))}<a class="btn ghost" href="#/absent">${icon("alert")} المتغيبين من الخدام</a>`;
    $("#week").onchange = (e) => { ui.week = weekStart(asDate(e.target.value || weekStart())); U.route(); };
  }

  Object.assign(U.pages, { report: reportView, reports: reportsView, absent: absentView });
  U.followUp = followUp;
})();
