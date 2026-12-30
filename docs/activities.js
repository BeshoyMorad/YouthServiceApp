/* الأنشطة (رحلة، كرنفال، مؤتمر): الأهلية بنسبة الانتظام والمشتركين والأقساط */
(function () {
  const U = window.UI;
  const { C, $, $$, main, ui, esc, enc, icon, empty, section, table, segmented, onSeg, stat, opt, rows, niceDate, asDate, formData, toast, ask, go, avatar, youthRow, norm, contact } = U;
  const TYPES = ["رحلة", "كرنفال", "مؤتمر"];
  const money = (n) => `${Math.round(n * 100) / 100} ج`;
  const activity = (id) => {
    const a = C.data().activities[id];
    return a && !a.deleted ? a : null;
  };
  const monthsBefore = (date, n) => {
    const d = asDate(date);
    d.setMonth(d.getMonth() - n);
    return C.ymd(d);
  };
  const participants = (aid) => rows("participants").filter((p) => p.activity_id === aid && C.data().youth[p.youth_id]);
  const paymentsOf = (aid, yid) => rows("payments").filter((p) => p.activity_id === aid && p.youth_id === yid).sort((a, b) => b.date.localeCompare(a.date));
  const paid = (aid, yid) => paymentsOf(aid, yid).reduce((s, p) => s + Number(p.amount), 0);
  const youthName = (id) => C.data().youth[id]?.name || "";

  /* نسبة الانتظام = أيام حضور المخدوم ÷ الأيام اللي اتسجل فيها حضور لأي حد في الفترة */
  function regularity(youthId, from, to) {
    const list = rows("attendance").filter((x) => x.date >= from && x.date <= to);
    const one = (kind) => {
      const total = new Set(list.filter((x) => x[kind]).map((x) => x.date)).size;
      const n = list.filter((x) => x[kind] && x.youth_id === youthId).length;
      return { n, total, pct: total ? Math.round((n / total) * 100) : 100 };
    };
    return { liturgy: one("liturgy"), meeting: one("meeting") };
  }
  const evaluate = (a, youthId, waived) => {
    const to = a.date < C.ymd() ? a.date : C.ymd();
    const r = regularity(youthId, a.eval_from, to);
    const okL = r.liturgy.pct >= a.liturgy_pct, okM = waived || r.meeting.pct >= a.meeting_pct;
    return { ...r, okL, okM, ok: okL && okM };
  };

  function activitiesView() {
    const list = rows("activities").sort((a, b) => b.date.localeCompare(a.date));
    main.innerHTML = `${C.isAdmin() ? `<a class="btn" href="#/actform">${icon("plus")} نشاط جديد</a>` : ""}<div class="grid">${list
      .map((a) => {
        const ps = participants(a.id), total = ps.reduce((s, p) => s + paid(a.id, p.youth_id), 0);
        return `<a class="row" href="#/activity/${enc(a.id)}"><span class="grow"><b>${esc(a.name)}</b><small>${esc(a.type)} · ${niceDate(a.date)} · ${money(a.price)}</small></span><span class="badge">${ps.length} مشترك</span><span class="badge ok">${money(total)}</span></a>`;
      })
      .join("")}</div>${list.length ? "" : empty("مفيش أنشطة لسه", "flag")}`;
  }

  function activityForm(id) {
    if (!C.isAdmin()) return go("#/activities");
    const a = (id && activity(id)) || { type: TYPES[0], date: C.ymd(), price: "", liturgy_pct: 50, meeting_pct: 50, installments: true };
    const num = (k, l, max) => `<label>${l}<input type="number" name="${k}" min="0" ${max ? `max="${max}"` : ""} inputmode="numeric" value="${esc(a[k])}" required></label>`;
    main.innerHTML = `<form class="card" id="act"><label>اسم النشاط<input name="name" maxlength="120" value="${esc(a.name)}" required></label>
        <label>النوع<select name="type">${TYPES.map((t) => opt(t, t, a.type)).join("")}</select></label>
        <label>تاريخ النشاط<input type="date" name="date" value="${a.date}" required></label>
        ${num("price", "السعر للفرد (جنيه)")}
        <label class="check"><input type="checkbox" name="installments" ${a.installments ? "checked" : ""}><span>مسموح بالتقسيط</span></label>
        <h3>نسبة الانتظام المطلوبة</h3>
        <label>نحسب الحضور من تاريخ<input type="date" name="eval_from" value="${a.eval_from || monthsBefore(a.date, 2)}" required></label>
        <div class="pair">${num("liturgy_pct", "القداسات %", 100)}${num("meeting_pct", "الاجتماعات %", 100)}</div>
        <button class="btn">حفظ</button>${id ? `<button type="button" class="btn ghost warn" id="del">مسح النشاط</button>` : ""}</form>`;
    const form = $("#act");
    let fromEdited = !!id;
    form.eval_from.oninput = () => (fromEdited = true);
    form.date.onchange = () => {
      if (!fromEdited && form.date.value) form.eval_from.value = monthsBefore(form.date.value, 2);
    };
    form.onsubmit = async (e) => {
      e.preventDefault();
      const f = formData(form);
      if (f.eval_from > f.date) return toast("تاريخ بداية الحساب لازم يكون قبل تاريخ النشاط", "bad");
      U.setDirty(false);
      const aid = id || C.uid();
      await C.op("activity.save", { id: aid, name: f.name.trim(), type: f.type, date: f.date, eval_from: f.eval_from, price: Number(f.price), liturgy_pct: Number(f.liturgy_pct), meeting_pct: Number(f.meeting_pct), installments: "installments" in f });
      toast("النشاط اتحفظ");
      location.replace("#/activity/" + enc(aid));
    };
    if (id)
      $("#del").onclick = async () => {
        if (!(await ask("مسح النشاط", "هيتمسح النشاط ومشتركينه من التطبيق", "مسح"))) return;
        U.setDirty(false);
        await C.op("activity.delete", { id });
        location.replace("#/activities");
      };
  }

  function activityView(id) {
    const a = activity(id);
    if (!a) return go("#/activities");
    const ps = participants(id).sort((x, y) => youthName(x.youth_id).localeCompare(youthName(y.youth_id), "ar"));
    const total = ps.reduce((s, p) => s + paid(id, p.youth_id), 0);
    const shown = ps.filter((p) => ui.pay === "all" || (paid(id, p.youth_id) >= a.price) === (ui.pay === "done"));
    main.innerHTML = `<div class="profile"><h2>${esc(a.name)}</h2><p>${esc(a.type)} · ${niceDate(a.date)} · ${money(a.price)}${a.installments ? " · بالتقسيط" : ""}</p>
        <p class="muted">المطلوب من ${niceDate(a.eval_from)}: قداسات ${a.liturgy_pct}% · اجتماعات ${a.meeting_pct}%</p>
        <div class="actions"><a class="btn" href="#/check/${enc(id)}">${icon("scan")} فحص وإضافة</a>${C.isAdmin() ? `<a class="btn ghost" href="#/actform/${enc(id)}">${icon("edit")} تعديل</a>` : ""}</div></div>
      <div class="stats three">${stat(ps.length, "مشترك", "users", "blue")}${stat(money(total), "اتدفع", "check", "green")}${stat(money(Math.max(0, ps.length * a.price - total)), "الباقي", "alert", "amber")}</div>
      ${segmented("pay", [["all", "الكل"], ["left", "لسه عليه"], ["done", "خالص"]], ui.pay)}
      <div class="grid">${shown
        .map((p) => {
          const y = C.data().youth[p.youth_id], done = paid(id, y.id), left = a.price - done;
          const notes = [y.grade, p.exception_reason && "استثناء: " + p.exception_reason, y.illnesses && "⚠ " + y.illnesses].filter(Boolean).join(" · ");
          return `<a class="row" href="#/participant/${enc(p.id)}">${avatar(y, "sm")}<span class="grow"><b>${esc(y.name)}</b><small>${esc(notes)}</small></span><span class="badge ${left <= 0 ? "ok" : done ? "gold" : "bad"}">${left <= 0 ? "خالص" : "باقي " + money(left)}</span></a>`;
        })
        .join("")}</div>${shown.length ? "" : empty("مفيش حد هنا", "users")}`;
    onSeg("pay", (v) => {
      ui.pay = v;
      U.route();
    });
  }

  /* فحص المخدوم بالاسم أو QR قبل ما يطلع */
  function checkView(id) {
    const a = activity(id);
    if (!a) return go("#/activities");
    main.innerHTML = `<p class="center muted">${esc(a.name)}</p><div class="pair"><input type="search" id="q" placeholder="اكتب اسم الولد"><button class="btn ghost narrow" id="camera">${icon("scan")} QR</button></div>
      <div id="scanbox" hidden><div class="scanner"><video id="cam" playsinline muted></video><span class="frame"></span></div><p id="msg" class="center">وجّه الكاميرا على الكود</p></div><div id="matches" class="grid"></div><div id="result"></div>`;
    let stop = null;
    const stopCamera = () => {
      stop?.();
      stop = null;
      $("#scanbox") && ($("#scanbox").hidden = true);
    };
    U.setCleanup(stopCamera);
    const show = (yid) => {
      stopCamera();
      $("#matches").innerHTML = "";
      result(a, yid);
    };
    $("#camera").onclick = () => {
      if (stop) return stopCamera();
      $("#scanbox").hidden = false;
      $("#result").innerHTML = "";
      stop = U.startCamera($("#cam"), (text) => {
        const yid = text.startsWith("YS1:") ? text.slice(4) : "";
        const y = C.data().youth[yid];
        if (!y || y.deleted) return toast("كود غير معروف (جرب مزامنة)", "bad");
        navigator.vibrate?.(80);
        show(yid);
      });
    };
    $("#q").oninput = (e) => {
      U.setDirty(false);
      const q = norm(e.target.value);
      $("#result").innerHTML = "";
      $("#matches").innerHTML = q ? C.youth().filter((y) => norm(y.name).includes(q)).slice(0, 8).map((y) => `<button type="button" class="row pick" data-y="${esc(y.id)}">${avatar(y, "sm")}<span class="grow"><b>${esc(y.name)}</b><small>${esc(y.grade)}</small></span></button>`).join("") : "";
      $$("[data-y]").forEach((b) => (b.onclick = () => show(b.dataset.y)));
    };
  }

  function result(a, yid) {
    const y = C.data().youth[yid], pid = a.id + "_" + yid;
    const joined = participants(a.id).some((p) => p.youth_id === yid);
    const third = y.grade === C.GRADES[2];
    let waived = false;
    const draw = () => {
      const r = evaluate(a, yid, waived);
      const line = (label, s, ok, need, skip) => `<div class="info"><small>${label} (المطلوب ${need}%)</small><span>${s.total ? `${s.pct}% · ${s.n} من ${s.total}` : "مفيش أيام متسجلة في الفترة"}</span><span class="badge ${ok ? "ok" : "bad"}">${skip ? "مستثنى" : ok ? "✓" : "✗"}</span></div>`;
      const add = joined
        ? `<a class="btn ghost" href="#/participant/${enc(pid)}">مشترك بالفعل · عرض الدفع</a>`
        : r.ok
          ? `<button class="btn success" id="add">إضافة للنشاط</button>`
          : C.isAdmin()
            ? `<label>سبب الاستثناء<input id="reason" maxlength="200"></label><button class="btn" id="add">إضافة كاستثناء</button>`
            : `<p class="muted center">لو فيه ظرف، أمين الخدمة يقدر يضيفه استثناء.</p>`;
      $("#result").innerHTML = `<div class="card"><a class="card-head" href="#/youth/${enc(yid)}">${avatar(y)}<span class="grow"><b>${esc(y.name)}</b><small>${esc(y.grade)}</small></span></a>
        ${y.illnesses ? `<div class="warn-box">${icon("alert")}<span><b>أمراض / حالة صحية:</b> ${esc(y.illnesses)}</span></div>` : ""}
        <h3 class="center ${r.ok ? "yes" : "neg"}">${r.ok ? "يقدر يطلع ✓" : "مش مستوفي النسبة ✗"}</h3>
        ${line("القداسات", r.liturgy, r.okL, a.liturgy_pct)}${line("الاجتماعات", r.meeting, r.okM, a.meeting_pct, waived)}
        ${C.isAdmin() && third && !joined ? `<label class="check"><input type="checkbox" id="waive" ${waived ? "checked" : ""}><span>من غير حساب حضور الاجتماع (تالتة ثانوي)</span></label>` : ""}
        ${add}</div>`;
      const w = $("#waive");
      if (w) w.onchange = () => { waived = w.checked; draw(); };
      const b = $("#add");
      if (b)
        b.onclick = async () => {
          const reason = $("#reason")?.value.trim() || "";
          if (!r.ok && !reason) return toast("اكتب سبب الاستثناء", "bad");
          U.setDirty(false);
          document.activeElement?.blur();
          await C.op("participant.add", { id: pid, activity_id: a.id, youth_id: yid, exception_reason: r.ok ? "" : reason, meeting_waived: waived });
          toast(`${y.name} اتضاف`);
          result(a, yid);
        };
    };
    draw();
  }

  function participantView(pid) {
    const p = C.data().participants[pid];
    const a = p && !p.deleted && activity(p.activity_id);
    const y = a && C.data().youth[p.youth_id];
    if (!y) return go("#/activities");
    const list = paymentsOf(a.id, y.id), done = paid(a.id, y.id), left = Math.max(0, a.price - done);
    main.innerHTML = `<div class="profile">${avatar(y, "lg")}<h2>${esc(y.name)}</h2><p>${esc(a.name)}</p><div class="actions">${contact(y.phone || y.father_phone || y.mother_phone)}<a class="round" href="#/youth/${enc(y.id)}" aria-label="صفحة المخدوم">${icon("users")}</a></div></div>
      ${y.illnesses ? `<div class="warn-box">${icon("alert")}<span><b>أمراض / حالة صحية:</b> ${esc(y.illnesses)}</span></div>` : ""}
      ${p.exception_reason ? `<div class="warn-box">${icon("alert")}<span><b>مضاف استثناء:</b> ${esc(p.exception_reason)}</span></div>` : ""}
      <div class="stats three">${stat(money(a.price), "السعر", "flag", "blue")}${stat(money(done), "دفع", "check", "green")}${stat(money(left), "الباقي", "alert", "amber")}</div>
      ${left > 0 ? `<form class="card" id="payform"><label>${a.installments ? "المبلغ" : "المبلغ (مفيش تقسيط)"}<input type="number" name="amount" min="1" max="${left}" step="any" inputmode="decimal" value="${a.installments ? "" : left}" ${a.installments ? "" : "readonly"} required></label><button class="btn success">تسجيل دفعة</button></form>` : ""}
      <div class="card">${list.length ? table(["التاريخ", "المبلغ", "استلمه", ...(C.isAdmin() ? [""] : [])], list.map((x) => `<tr><th>${niceDate(x.date)}</th><td>${money(x.amount)}</td><td>${esc(C.userName(x.by))}</td>${C.isAdmin() ? `<td><button class="x" data-delp="${esc(x.id)}" aria-label="مسح">${icon("trash")}</button></td>` : ""}</tr>`).join("")) : empty("مفيش دفعات لسه", "doc")}</div>
      ${!list.length && (C.isAdmin() || p.added_by === C.me.id) ? `<button class="btn ghost warn" id="remove">شيل من النشاط</button>` : ""}`;
    const form = $("#payform");
    if (form)
      form.onsubmit = async (e) => {
        e.preventDefault();
        const amount = Number(formData(form).amount);
        if (!(amount > 0 && amount <= left)) return toast("المبلغ غير صحيح", "bad");
        if (!(await ask("تسجيل دفعة", `${money(amount)} من ${y.name}`, "تسجيل"))) return;
        U.setDirty(false);
        await C.op("payment.add", { id: C.uid(), activity_id: a.id, youth_id: y.id, amount, date: C.ymd() });
        toast("الدفعة اتسجلت");
        U.route();
      };
    $$("[data-delp]").forEach((b) => (b.onclick = async () => (await ask("مسح الدفعة", "هتمسح الدفعة دي؟", "مسح")) && C.op("payment.delete", { id: b.dataset.delp })));
    const rm = $("#remove");
    if (rm)
      rm.onclick = async () => {
        if (!(await ask("شيل من النشاط", y.name, "شيل"))) return;
        await C.op("participant.delete", { id: pid });
        location.replace("#/activity/" + enc(a.id));
      };
  }

  U.regularity = regularity;
  Object.assign(U.pages, { activities: activitiesView, activity: activityView, actform: activityForm, check: checkView, participant: participantView });
})();
