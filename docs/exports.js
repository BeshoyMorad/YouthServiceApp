/* تقارير المخدومين والخدام: عرض وطباعة PDF وملف Excel — لأمين الخدمة */
(function () {
  const U = window.UI;
  const { C, $, main, ui, esc, enc, icon, empty, table, opt, rows, niceDate, asDate, go, toast } = U;

  const defaultFrom = () => {
    const d = new Date();
    d.setMonth(d.getMonth() - 2);
    return C.ymd(d);
  };
  const inRange = (d) => d >= ui.from && d <= ui.to;
  const byName = (a, b) => a.name.localeCompare(b.name, "ar");
  const count = (list, k) => list.filter((x) => x[k]).length;
  const yes = (v) => (v ? "✓" : "–");
  const servants = () => C.data().users.filter((u) => u.active !== false).sort(byName);

  /* كل تقرير = قايمة أجزاء [{title, head, rows}] تتعرض وتتصدر بنفس الشكل */
  function youthSummary(list) {
    const att = rows("attendance").filter((a) => inRange(a.date));
    const visits = rows("visits").filter((v) => inRange(v.date));
    const days = { liturgy: new Set(), meeting: new Set() };
    att.forEach((a) => Object.keys(days).forEach((k) => a[k] && days[k].add(a.date)));
    return {
      title: "ملخص",
      head: ["الاسم", "المرحلة", "الخادم", `القداسات (من ${days.liturgy.size})`, `الاجتماعات (من ${days.meeting.size})`, "التناول", "الاعتراف", "آخر اجتماع", "النقط", "الافتقاد"],
      rows: [...list].sort(byName).map((y) => {
        const mine = att.filter((a) => a.youth_id === y.id), last = C.lastMeeting(y.id);
        return [y.name, y.grade, y.servant_id ? C.userName(y.servant_id) : "", count(mine, "liturgy"), count(mine, "meeting"), count(mine, "communion"), count(mine, "confession"), last ? niceDate(last) : "", C.balance(y.id), visits.filter((v) => v.youth_id === y.id).length];
      }),
    };
  }
  function youthDetails(y) {
    const att = rows("attendance").filter((a) => a.youth_id === y.id && inRange(a.date) && (a.liturgy || a.meeting || a.communion)).sort((a, b) => b.date.localeCompare(a.date));
    const visits = rows("visits").filter((v) => v.youth_id === y.id && inRange(v.date)).sort((a, b) => b.date.localeCompare(a.date));
    return [
      youthSummary([y]),
      { title: "سجل الحضور", head: ["التاريخ", "القداس", "الاجتماع", "التناول"], rows: att.map((a) => [niceDate(a.date), yes(a.liturgy), yes(a.meeting), yes(a.communion)]) },
      { title: "الافتقاد", head: ["التاريخ", "الخادم", "ملاحظات"], rows: visits.map((v) => [niceDate(v.date), C.userName(v.by), v.notes || ""]) },
    ];
  }
  const weeksOf = (uid) => rows("reports").filter((r) => r.user_id === uid && r.week_start >= C.ymd(new Date(asDate(ui.from).getTime() - 6 * 864e5)) && r.week_start <= ui.to).sort((a, b) => b.week_start.localeCompare(a.week_start));
  function servantSummary(list) {
    return {
      title: "ملخص",
      head: ["الخادم", "المرحلة", "أسابيع متسجلة", "الخدمة", "القداسات", "التناول", "التحضير", "اجتماع الخدام", "عدد الافتقادات", "أولاده اللي افتقدهم"],
      rows: list.map((u) => {
        const r = weeksOf(u.id), held = r.filter((x) => x.had_servants_meeting);
        const visits = rows("visits").filter((v) => v.by === u.id && inRange(v.date));
        const mine = C.youth().filter((y) => y.servant_id === u.id);
        const seen = mine.filter((y) => visits.some((v) => v.youth_id === y.id)).length;
        return [u.name, u.role === "admin" ? "أمين" : u.grade, r.length, count(r, "meeting"), count(r, "liturgy"), count(r, "communion"), count(r, "prepared_lesson"), `${count(held, "servants_meeting")} من ${held.length}`, visits.length, `${seen} من ${mine.length}`];
      }),
    };
  }
  function servantDetails(u) {
    return [
      servantSummary([u]),
      {
        title: "الأسابيع",
        head: ["أسبوع", "التحضير", "الخدمة", "القداس", "التناول", "اجتماع الخدام", "مجاش الخدمة ليه", "مجاش اجتماع الخدام ليه", "ملاحظات"],
        rows: weeksOf(u.id).map((r) => [niceDate(r.week_start), yes(r.prepared_lesson), yes(r.meeting), yes(r.liturgy), yes(r.communion), r.had_servants_meeting ? yes(r.servants_meeting) : "لا يوجد", r.absence_reason || "", r.meeting_absence_reason || "", r.notes || ""]),
      },
    ];
  }

  const KINDS = [["youth", "ولد معين"], ["grade", "مرحلة معينة"], ["all", "كل المخدومين"], ["servant", "خادم معين"], ["servants", "كل الخدام"]];
  const choices = (kind) =>
    kind === "youth" ? [...C.youth()].sort(byName).map((y) => [y.id, `${y.name} · ${y.grade}`])
    : kind === "grade" ? C.GRADES.map((g) => [g, g])
    : kind === "servant" ? servants().map((u) => [u.id, u.name])
    : null;

  function build(kind, pick) {
    if (kind === "youth") {
      const y = C.data().youth[pick];
      return y && { name: y.name, parts: youthDetails(y) };
    }
    if (kind === "grade") return { name: pick, parts: [youthSummary(C.youth().filter((y) => y.grade === pick))] };
    if (kind === "all") return { name: "كل المخدومين", parts: [youthSummary(C.youth())] };
    if (kind === "servant") {
      const u = servants().find((x) => x.id === pick);
      return u && { name: u.name, parts: servantDetails(u) };
    }
    return { name: "كل الخدام", parts: [servantSummary(servants())] };
  }

  /* CSV بعلامة UTF-8 عشان Excel يقرا العربي، ومن غير ما أي خانة تتنفذ كمعادلة */
  const cell = (v) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const csv = (title, parts) =>
    "\ufeff" + [[title], ...parts.flatMap((p) => [[], [p.title], p.head, ...p.rows])].map((r) => r.map(cell).join(",")).join("\r\n");

  async function download(name, text) {
    const file = new File([text], name, { type: "text/csv" });
    if (/iPhone|iPad|Android/i.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  function exportView(arg) {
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
    for (const [id, key] of [["kind", "kind"], ["pick", "pick"], ["from", "from"], ["to", "to"]]) {
      const el = $("#" + id);
      if (el)
        el.onchange = () => {
          ui[key] = el.value;
          U.setDirty(false);
          el.blur();
          U.route();
        };
    }
    if (report) {
      const file = `تقرير ${report.name} ${ui.to}`.replace(/[^\p{L}\p{N} ._-]/gu, " ");
      $("#pdf").onclick = () => {
        const title = document.title;
        document.title = file;
        window.print();
        document.title = title;
      };
      $("#excel").onclick = () => download(file + ".csv", csv(`${report.name} · ${period}`, report.parts)).catch(() => toast("معرفناش نطلع الملف", "bad"));
    }
  }

  U.pages.export = exportView;
})();
