/* الواجهة */
(function () {
  const C = window.Core;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const enc = encodeURIComponent;
  const main = $("#main");
  const ui = {
    tab: "mine",
    grade: "",
    sort: "name",
    search: "",
    date: C.ymd(),
    month: {},
    ytab: "attendance",
    atab: "mark",
    filter: "all",
    scanMode: "open",
    week: "",
  };
  const RANKS = ["غير مرشوم", "إبصالتس", "أغنسطس"];
  const FIELDS = [
    ["liturgy", "قداس"],
    ["meeting", "اجتماع"],
    ["communion", "تناول"],
  ];
  const REPORT = [
    ["prepared_lesson", "التحضير"],
    ["liturgy", "القداس"],
    ["communion", "التناول"],
    ["meeting", "الاجتماع"],
  ];
  const ABSENT_WEEKS = 3;
  const VISITS = { home: "زيارة منزلية", phone: "مكالمة", walk: "تمشية (عمل فردي)" };
  const STAGES = [
    "حضانة",
    ...["أولى", "تانية", "تالتة", "رابعة", "خامسة", "سادسة"].map((n) => n + " ابتدائي"),
    ...["أولى", "تانية", "تالتة"].map((n) => n + " إعدادي"),
    ...["أولى", "تانية", "تالتة"].map((n) => n + " ثانوي"),
    "شباب",
  ];
  /* الحقول الجديدة بتظهر بس بعد تحديث السيرفر، عشان ما تضيعش بيانات */
  const extended = () => C.state.api >= 2;
  const siblings = (y) => {
    try {
      const list = JSON.parse(y.siblings || "[]");
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  };
  const siblingRow = (s = {}) =>
    `<div class="sibling"><input class="sib-name" placeholder="الاسم" maxlength="60" value="${esc(s.name)}"><select class="sib-stage" aria-label="السنة الدراسية">${opt("", "السنة", s.stage)}${STAGES.map((g) => opt(g, g, s.stage)).join("")}</select><button type="button" class="x sib-del" aria-label="مسح">✕</button></div>`;
  let cleanup = null,
    dirty = false;

  /* ---------- أيقونات ---------- */
  const PATHS = {
    home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
    users:
      '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-4 3-6 6.500-6s6 2 6.500 6"/><path d="M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3.200 2.700 3.500 5.500"/>',
    scan: '<path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4M7 12h10"/>',
    check:
      '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8 12 3 3 5-6"/>',
    grid: '<rect x="4" y="4" width="6" height="6" rx="1.500"/><rect x="14" y="4" width="6" height="6" rx="1.500"/><rect x="4" y="14" width="6" height="6" rx="1.500"/><rect x="14" y="14" width="6" height="6" rx="1.500"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    back: '<path d="m9 5 7 7-7 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    star: '<path d="m12 3 2.700 5.600 6.100.8-4.500 4.200 1.200 6L12 16.600 6.500 19.600l1.200-6L3.200 9.400l6.100-.8z"/>',
    phone:
      '<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    qr: '<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><path d="M14 14h2v2h-2zM18 14h2M14 19h2M18 18h2v2h-2z"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.500 6.500 4 4"/>',
    doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
    cake: '<path d="M4 20h16M5 20v-7h14v7M5 16c2 1.500 4 1.500 7 0s5-1.500 7 0M12 13V9"/><path d="M12 6V4"/>',
    alert: '<path d="M12 4 2.500 20h19z"/><path d="M12 10v4M12 17h.01"/>',
    sync: '<path d="M20 11a8 8 0 0 0-14-5L4 8M4 4v4h4M4 13a8 8 0 0 0 14 5l2-2M20 20v-4h-4"/>',
    print: '<path d="M7 9V4h10v5M7 17H4v-7h16v7h-3"/><path d="M7 14h10v6H7z"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    out: '<path d="M10 4H5v16h5M14 8l4 4-4 4M8 12h10"/>',
    pin: '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11"/><circle cx="12" cy="10" r="2.500"/>',
    trash: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>',
  };
  const icon = (n) =>
    `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${PATHS[n]}</svg>`;

  /* ---------- أدوات ---------- */
  const norm = (s) =>
    String(s || "")
      .replace(/[أإآ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .trim()
      .toLowerCase();
  const locale = "ar-EG-u-nu-latn";
  const asDate = (d) => new Date(d + "T12:00");
  const niceDate = (d) =>
    d
      ? asDate(d).toLocaleDateString(locale, {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "—";
  const dayName = (d) =>
    asDate(d).toLocaleDateString(locale, { weekday: "long" });
  const monthName = (m) =>
    asDate(m + "-01").toLocaleDateString(locale, {
      month: "long",
      year: "numeric",
    });
  const thisMonth = () => C.ymd().slice(0, 7);
  const weekStart = (d = new Date()) => {
    const x = new Date(d);
    x.setDate(x.getDate() - ((x.getDay() + 1) % 7));
    return C.ymd(x);
  }; // السبت
  const go = (hash) => {
    location.hash = hash;
  };
  const rows = (t) => Object.values(C.data()[t]).filter((r) => !r.deleted);
  const formData = (f) => Object.fromEntries(new FormData(f));
  const opt = (value, label, current) =>
    `<option value="${esc(value)}" ${value === current ? "selected" : ""}>${esc(label)}</option>`;
  const gradeSelect = (name, current, blank) =>
    `<select name="${name}">${blank ? opt("", blank, current) : ""}${C.GRADES.map((g) => opt(g, g, current)).join("")}</select>`;

  function toast(msg, type = "ok") {
    const t = $("#toast");
    t.className = type;
    t.innerHTML = `${icon(type === "ok" ? "check" : "alert")}<span>${esc(msg)}</span>`;
    t.hidden = false;
    clearTimeout(t._h);
    t._h = setTimeout(() => (t.hidden = true), 2800);
  }
  function ask(title, text, yes = "تأكيد") {
    const d = $("#dialog");
    d.innerHTML = `<div class="dlg-ic">${icon("alert")}</div><h3 class="center">${esc(title)}</h3><p class="center muted">${esc(text)}</p><div class="pair"><button class="btn danger" id="yes">${esc(yes)}</button><button class="btn ghost" id="no">إلغاء</button></div>`;
    d.showModal();
    return new Promise((ok) => {
      $("#yes").onclick = () => {
        d.close();
        ok(true);
      };
      $("#no").onclick = () => {
        d.close();
        ok(false);
      };
      d.oncancel = () => ok(false);
    });
  }

  const avatar = (y, cls = "") =>
    /^data:image\//.test(y.photo || "")
      ? `<img class="avatar ${cls}" src="${esc(y.photo)}" alt="">`
      : `<span class="avatar ${cls} c${C.GRADES.indexOf(y.grade) + 1}">${esc(y.name.trim()[0] || "؟")}</span>`;
  const youthRow = (
    y,
    sub,
    extra = `<span class="badge gold">${icon("star")}${C.balance(y.id)}</span>`,
  ) =>
    `<a class="row" href="#/youth/${enc(y.id)}">${avatar(y)}<span class="grow"><b>${esc(y.name)}</b><small>${esc(sub ?? y.grade)}</small></span>${extra}</a>`;
  const empty = (text, ic = "users") =>
    `<div class="empty">${icon(ic)}<p>${esc(text)}</p></div>`;
  const section = (title, link, label = "عرض الكل") =>
    `<div class="section"><h3>${esc(title)}</h3>${link ? `<a href="${link}">${label}</a>` : ""}</div>`;
  const segmented = (name, items, current) =>
    `<div class="seg">${items.map(([k, l]) => `<button type="button" data-${name}="${k}" class="${current === k ? "on" : ""}">${l}</button>`).join("")}</div>`;
  const onSeg = (name, fn) =>
    $$(`[data-${name}]`).forEach(
      (b) => (b.onclick = () => fn(b.dataset[name])),
    );
  const stat = (value, label, ic, color, href) =>
    `<a class="stat ${color}" ${href ? `href="${href}"` : ""}>${icon(ic)}<b>${value}</b><small>${label}</small></a>`;
  const table = (head, body, foot = "") =>
    `<div class="table-wrap"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${body}</tbody>${foot ? `<tfoot>${foot}</tfoot>` : ""}</table></div>`;
  const mark = (v) =>
    v ? '<span class="yes">✓</span>' : '<span class="no">–</span>';

  /* فلتر الشهور: القيمة الافتراضية الشهر الحالي، و all يعني كل الشهور */
  function monthFilter(key, dates, allowAll = true) {
    const months = [
      ...new Set([thisMonth(), ...dates.map((d) => d.slice(0, 7))]),
    ]
      .sort()
      .reverse();
    let cur = ui.month[key] || thisMonth();
    if (!months.includes(cur) && !(allowAll && cur === "all"))
      cur = thisMonth();
    return {
      value: cur,
      match: (d) => cur === "all" || d.startsWith(cur),
      html: `<label class="month">الشهر<select data-month="${key}">${allowAll ? opt("all", "كل الشهور", cur) : ""}${months.map((m) => opt(m, monthName(m), cur)).join("")}</select></label>`,
    };
  }
  const bindMonth = () =>
    $$("[data-month]").forEach(
      (s) =>
        (s.onchange = () => {
          ui.month[s.dataset.month] = s.value;
          route();
        }),
    );

  /* ---------- التنبيهات ---------- */
  const myScope = () =>
    C.isAdmin() ? C.youth() : C.youth().filter((y) => y.servant_id === C.me.id);
  function alerts() {
    const list = [],
      me = C.me,
      s = C.state;
    s.failed.forEach((f) =>
      list.push({
        type: "sync",
        level: "red",
        ic: "alert",
        title: "عملية لم تُقبل",
        text: `${f.error} — ${C.data().youth[f.data.youth_id || f.data.id]?.name || f.data.name || f.type}`,
        href: "#/sync",
      }),
    );
    if (s.outbox.length)
      list.push({
        type: "sync",
        level: "blue",
        ic: "sync",
        title: `${s.outbox.length} عملية مستنية الرفع`,
        text: "هتترفع أول ما النت يرجع",
        href: "#/sync",
      });
    if (!C.data().reports[me.id + "_" + weekStart()])
      list.push({
        type: "report",
        level: "blue",
        ic: "doc",
        title: "تقرير الأسبوع",
        text: "لسه ما سجلتش تقريرك",
        href: "#/report",
      });
    if (C.isAdmin()) {
      const missing = C.data().users.filter(
        (u) =>
          u.active !== false &&
          u.role === "servant" &&
          !C.data().reports[u.id + "_" + weekStart()],
      );
      if (missing.length)
        list.push({
          type: "report",
          level: "amber",
          ic: "doc",
          title: `خدام لم يرسلوا التقرير: ${missing.length}`,
          text: missing.map((u) => u.name).join("، "),
          href: "#/reports",
        });
    }
    const week = [...Array(7)].map((_, i) =>
      C.ymd(new Date(Date.now() + i * 864e5)).slice(5),
    );
    C.youth()
      .filter((y) => y.birthdate && week.includes(y.birthdate.slice(5)))
      .forEach((y) =>
        list.push({
          type: "birthday",
          level: "pink",
          ic: "cake",
          title: `عيد ميلاد ${y.name}`,
          text:
            y.birthdate.slice(5) === C.ymd().slice(5)
              ? "النهارده 🎉"
              : `يوم ${asDate(C.ymd().slice(0, 4) + "-" + y.birthdate.slice(5)).toLocaleDateString(locale, { day: "numeric", month: "long" })}`,
          href: "#/youth/" + enc(y.id),
          phone: y.phone,
        }),
      );
    C.absent(myScope(), ABSENT_WEEKS).forEach((x) => {
      const weeks = x.last
        ? Math.floor((Date.now() - asDate(x.last)) / (7 * 864e5))
        : 0;
      list.push({
        type: "absent",
        level: !x.last || weeks >= 6 ? "red" : "amber",
        ic: "alert",
        title: x.youth.name,
        text: x.last
          ? `غايب من ${weeks} أسابيع · آخر حضور ${niceDate(x.last)}`
          : "لم يسجل له أي حضور اجتماع",
        sub: x.youth.grade,
        href: "#/youth/" + enc(x.youth.id),
        phone: x.youth.phone || x.youth.father_phone || x.youth.mother_phone,
      });
    });
    return list;
  }
  const wa = (n) => {
    const d = String(n).replace(/\D/g, "");
    return "https://wa.me/" + (d.startsWith("0") ? "2" + d : d);
  };
  const contact = (n) =>
    n
      ? `<a class="round" href="tel:${esc(n)}" aria-label="اتصال">${icon("phone")}</a><a class="round green" href="${wa(n)}" target="_blank" rel="noopener" aria-label="واتساب">${icon("chat")}</a>`
      : "";
  const noteCard = (a) =>
    `<div class="note ${a.level}"><a class="note-main" href="${a.href}"><span class="note-ic">${icon(a.ic)}</span><span class="grow"><b>${esc(a.title)}</b><small>${esc(a.text)}</small>${a.sub ? `<span class="badge">${esc(a.sub)}</span>` : ""}</span></a>${a.phone ? `<span class="note-actions">${contact(a.phone)}</span>` : ""}</div>`;

  function alertsView() {
    const all = alerts(),
      list = all.filter((a) => ui.filter === "all" || a.type === ui.filter);
    const count = (t) => all.filter((a) => t === "all" || a.type === t).length;
    main.innerHTML = `${segmented(
      "filter",
      [
        ["all", "الكل"],
        ["absent", "الغياب"],
        ["birthday", "أعياد"],
        ["report", "التقارير"],
        ["sync", "المزامنة"],
      ].map(([k, l]) => [k, `${l} <i>${count(k)}</i>`]),
      ui.filter,
    )}
      <div class="grid">${list.map(noteCard).join("")}</div>${list.length ? "" : empty("مفيش تنبيهات 👌", "bell")}`;
    onSeg("filter", (v) => {
      ui.filter = v;
      route();
    });
  }

  /* ---------- الدخول والرئيسية ---------- */
  function loginView() {
    main.innerHTML = `<div class="login"><div class="logo"><img src="icons/icon-192.png" alt=""></div><h2>متابعة خدمة ثانوي</h2><p class="muted">كنيسة الملاك روفائيل بالعشرين</p>
      <form class="card"><label>رقم التليفون<input name="phone" autocomplete="username" required></label>
      <label>الباسورد<input name="password" type="password" autocomplete="current-password" required></label>
      <button class="btn">دخول</button><p class="err"></p></form></div>`;
    $("form").onsubmit = async (e) => {
      e.preventDefault();
      const f = formData(e.target),
        btn = $("button", e.target);
      btn.disabled = true;
      btn.textContent = "جاري الدخول...";
      try {
        await C.login(f.phone, f.password);
        route();
      } catch (err) {
        $(".err").textContent = err.message;
        btn.disabled = false;
        btn.textContent = "دخول";
      }
    };
  }

  const tile = (href, ic, label, color) =>
    `<a class="tile" href="${href}"><span class="${color}">${icon(ic)}</span>${label}</a>`;
  function homeView() {
    const me = C.me,
      all = C.youth(),
      scope = myScope(),
      list = alerts();
    const absent = list.filter((a) => a.type === "absent"),
      birthdays = list.filter((a) => a.type === "birthday");
    const today = rows("attendance").filter(
      (a) => a.date === C.ymd() && a.meeting,
    ).length;
    main.innerHTML = `<div class="hero"><small>${dayName(C.ymd())}، ${niceDate(C.ymd())}</small><h2>أهلاً ${esc(me.name)}</h2><p>${C.isAdmin() ? "أمين الخدمة" : "خادم"}${me.grade ? " · " + esc(me.grade) : ""}</p></div>
      <div class="stats">${stat(all.length, "كل المخدومين", "users", "blue", "#/youth")}${stat(scope.length, C.isAdmin() ? "في الخدمة" : "أولادي", "star", "violet", "#/youth")}${stat(today, "اجتماع النهارده", "check", "green", "#/attendance")}${stat(absent.length, "متغيبين", "alert", "red", "#/alerts")}</div>
      ${section("الوصول السريع")}
      <div class="tiles">${tile("#/scan", "scan", "Scan", "blue")}${tile("#/attendance", "check", "الحضور", "green")}${tile("#/new", "plus", "مخدوم جديد", "violet")}${tile("#/report", "doc", "تقريري", "amber")}${tile("#/cards", "qr", "كروت QR", "pink")}${C.isAdmin() ? tile("#/users", "users", "الخدام", "blue") + tile("#/reports", "doc", "تقارير الخدام", "green") : ""}${tile("#/alerts", "bell", "التنبيهات", "red")}</div>
      <div class="cols"><div>${section("محتاجين افتقاد", absent.length > 4 ? "#/alerts" : "")}${absent.slice(0, 4).map(noteCard).join("") || empty("مفيش متغيبين 👌", "check")}</div>
      <div>${section("أعياد ميلاد الأسبوع")}${birthdays.map(noteCard).join("") || empty("مفيش أعياد ميلاد الأسبوع ده", "cake")}</div></div>`;
  }

  /* ---------- المخدومين ---------- */
  function filtered() {
    const me = C.me,
      q = norm(ui.search);
    return C.youth()
      .filter((y) =>
        ui.tab === "mine"
          ? y.servant_id === me.id
          : ui.tab === "grade"
            ? y.grade === me.grade
            : !ui.grade || y.grade === ui.grade,
      )
      .filter(
        (y) => !q || norm(y.name).includes(q) || (y.phone || "").includes(q),
      );
  }
  const scopeTabs = () => {
    // الخادم من غير أولاد متعينين يبدأ من "الكل"
    if (ui.tab === "mine" && !C.youth().some((y) => y.servant_id === C.me.id))
      ui.tab = "all";
    if (ui.tab === "grade" && !C.me.grade) ui.tab = "all";
    return (
      segmented(
        "tab",
        [
          ["mine", "أولادي"],
          ...(C.me.grade ? [["grade", "مرحلتي"]] : []),
          ["all", "الكل"],
        ],
        ui.tab,
      ) +
      (ui.tab === "all"
        ? `<div class="chips">${[["", "كل المراحل"], ...C.GRADES.map((g) => [g, g])].map(([k, l]) => `<button type="button" data-grade="${k}" class="${ui.grade === k ? "on" : ""}">${l}</button>`).join("")}</div>`
        : "")
    );
  };
  const searchBox = () =>
    `<input id="search" type="search" placeholder="🔍 بحث بالاسم أو التليفون" value="${esc(ui.search)}">`;
  function bindFilters(redraw) {
    onSeg("tab", (v) => {
      ui.tab = v;
      route();
    });
    onSeg("grade", (v) => {
      ui.grade = v;
      route();
    });
    $("#search").oninput = (e) => {
      ui.search = e.target.value;
      redraw();
    };
  }

  function youthListView() {
    main.innerHTML = `${scopeTabs()}<div class="toolbar">${searchBox()}<select id="sort" aria-label="الترتيب">${opt("name", "بالاسم", ui.sort)}${opt("points", "بالنقط", ui.sort)}${opt("absent", "الأقدم حضوراً", ui.sort)}</select></div><p class="muted" id="count"></p><div class="grid" id="list"></div><a class="fab" href="#/new" aria-label="إضافة مخدوم">${icon("plus")}</a>`;
    const draw = () => {
      const list = filtered(),
        last = {};
      list.forEach((y) => (last[y.id] = C.lastMeeting(y.id)));
      if (ui.sort === "points")
        list.sort((a, b) => C.balance(b.id) - C.balance(a.id));
      if (ui.sort === "absent")
        list.sort((a, b) => last[a.id].localeCompare(last[b.id]));
      $("#count").textContent = `${list.length} مخدوم`;
      $("#list").innerHTML =
        list
          .map((y) =>
            youthRow(
              y,
              `${y.grade} · ${last[y.id] ? "آخر اجتماع " + niceDate(last[y.id]) : "لم يحضر بعد"}`,
            ),
          )
          .join("") || empty("لا يوجد مخدومين");
    };
    $("#sort").onchange = (e) => {
      ui.sort = e.target.value;
      draw();
    };
    draw();
    bindFilters(draw);
  }

  /* ---------- الحضور ---------- */
  const toggles = (y, date) => {
    const a = C.data().attendance[y.id + "_" + date] || {};
    return `<div class="toggles">${FIELDS.map(([k, l]) => `<button type="button" data-y="${esc(y.id)}" data-f="${k}" class="${a[k] ? "on" : ""}" aria-pressed="${!!a[k]}">${l}</button>`).join("")}</div>`;
  };
  const bindToggles = () =>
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
  const dateInput = () =>
    `<label>التاريخ<input type="date" id="date" value="${ui.date}" max="${C.ymd()}"></label>`;
  const bindDate = () => {
    const d = $("#date");
    if (d)
      d.onchange = (e) => {
        ui.date = e.target.value || C.ymd();
        route();
      };
  };

  function attendanceView() {
    const marking = ui.atab === "mark";
    const att = rows("attendance");
    const month = monthFilter(
      "log",
      att.map((a) => a.date),
      false,
    );
    main.innerHTML = `${segmented(
      "atab",
      [
        ["mark", "تسجيل الحضور"],
        ["log", "سجل الشهر"],
      ],
      ui.atab,
    )}<div class="filters">${marking ? dateInput() : month.html}</div>${scopeTabs()}${searchBox()}<div id="list"></div>`;
    const draw = () => {
      const list = filtered();
      if (!list.length)
        return ($("#list").innerHTML = empty("لا يوجد مخدومين"));
      if (marking) {
        const present = list.filter(
          (y) => C.data().attendance[y.id + "_" + ui.date]?.meeting,
        ).length;
        $("#list").innerHTML =
          `<p class="muted">حضر الاجتماع ${present} من ${list.length} · كل ضغطة بتتحفظ لوحدها</p><div class="grid">${list.map((y) => `<div class="card"><a class="card-head" href="#/youth/${enc(y.id)}">${avatar(y, "sm")}<span class="grow"><b>${esc(y.name)}</b><small>${esc(y.grade)}</small></span></a>${toggles(y, ui.date)}</div>`).join("")}</div>`;
        return bindToggles();
      }
      const inMonth = att.filter((a) => month.match(a.date));
      const days = new Set(inMonth.filter((a) => a.meeting).map((a) => a.date))
        .size;
      $("#list").innerHTML =
        `<p class="muted">أيام الاجتماع المسجلة في ${monthName(month.value)}: ${days}</p>` +
        table(
          ["المخدوم", ...FIELDS.map((f) => f[1])],
          list
            .map((y) => {
              const mine = inMonth.filter((a) => a.youth_id === y.id);
              return `<tr><th><a href="#/youth/${enc(y.id)}">${esc(y.name)}</a></th>${FIELDS.map(([k]) => `<td>${mine.filter((a) => a[k]).length}</td>`).join("")}</tr>`;
            })
            .join(""),
        );
    };
    onSeg("atab", (v) => {
      ui.atab = v;
      route();
    });
    draw();
    bindDate();
    bindMonth();
    bindFilters(draw);
  }

  /* ---------- صفحة المخدوم ---------- */
  function youthView(id) {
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
        <div class="actions">${contact(y.phone)}<button class="round" id="qr" aria-label="عرض QR">${icon("qr")}</button>${edit ? `<a class="round" href="#/edit/${enc(id)}" aria-label="تعديل">${icon("edit")}</a>` : ""}</div></div>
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
      dirty = false;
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

  function attendancePane(y, att) {
    const edit = C.canEdit(y),
      today = C.data().attendance[y.id + "_" + ui.date] || {};
    const month = monthFilter(
        "att",
        att.map((a) => a.date),
      ),
      list = att.filter(
        (a) => month.match(a.date) && (!a.confession || a.behavior || FIELDS.some(([k]) => a[k])),
      );
    $("#pane").innerHTML =
      `<div class="card"><h3>تسجيل يوم</h3>${dateInput()}${toggles(y, ui.date)}${edit ? `<label>ملاحظات السلوك<input id="behavior" value="${esc(today.behavior)}"></label>` : ""}</div>
      <div class="card">${month.html}${
        list.length
          ? table(
              ["التاريخ", ...FIELDS.map((f) => f[1]), "ملاحظات"],
              list
                .map(
                  (a) =>
                    `<tr><th>${niceDate(a.date)}</th>${FIELDS.map(([k]) => `<td>${mark(a[k])}</td>`).join("")}<td class="wrap">${esc(a.behavior)}</td></tr>`,
                )
                .join(""),
              `<tr><th>الإجمالي</th>${FIELDS.map(([k]) => `<td>${list.filter((a) => a[k]).length}</td>`).join("")}<td></td></tr>`,
            )
          : empty("مفيش حضور مسجل في الفترة دي", "check")
      }</div>`;
    bindDate();
    bindToggles();
    const beh = $("#behavior");
    if (beh)
      beh.onchange = () =>
        C.op("attendance.set", {
          youth_id: y.id,
          date: ui.date,
          behavior: beh.value,
        });
  }

  function pointsPane(y) {
    const all = rows("points")
      .filter((p) => p.youth_id === y.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    const month = monthFilter(
        "pts",
        all.map((p) => p.date),
      ),
      list = all.filter((p) => month.match(p.date));
    const plus = list
        .filter((p) => p.amount > 0)
        .reduce((s, p) => s + p.amount, 0),
      minus = list
        .filter((p) => p.amount < 0)
        .reduce((s, p) => s + p.amount, 0);
    const can = (p) => C.isAdmin() || p.by === C.me.id;
    $("#pane").innerHTML =
      `<form class="card" id="points"><h3>إضافة أو خصم</h3><input name="amount" type="number" inputmode="numeric" min="1" max="10000" placeholder="عدد النقط" required><input name="reason" placeholder="السبب" maxlength="200">
        <div class="pair"><button class="btn success" value="1">إضافة</button><button class="btn danger" value="-1">خصم</button></div></form>
      <div class="card">${month.html}<div class="sums"><span class="yes">إضافة <b dir="ltr">+${plus}</b></span><span class="neg">خصم <b dir="ltr">${minus}</b></span><span>الصافي <b dir="ltr">${plus + minus}</b></span></div>
      ${
        list.length
          ? table(
              ["التاريخ", "النقط", "السبب", "الخادم", ""],
              list
                .map(
                  (p) =>
                    `<tr><th>${niceDate(p.date)}</th><td><span class="badge ${p.amount > 0 ? "ok" : "bad"}" dir="ltr">${p.amount > 0 ? "+" : ""}${p.amount}</span></td><td class="wrap">${esc(p.reason)}</td><td>${esc(C.userName(p.by))}</td><td>${can(p) ? `<button class="x" data-delp="${esc(p.id)}" aria-label="مسح">${icon("trash")}</button>` : ""}</td></tr>`,
                )
                .join(""),
            )
          : empty("مفيش نقط في الفترة دي", "star")
      }</div>`;
    $("#points").onsubmit = (e) => {
      e.preventDefault();
      const f = formData(e.target),
        sign = Number(e.submitter?.value || 1);
      const amount = Math.round(Math.abs(Number(f.amount))) * sign;
      if (!amount) return;
      dirty = false;
      document.activeElement?.blur();
      C.op("points.add", {
        id: C.uid(),
        youth_id: y.id,
        amount,
        reason: f.reason,
        date: C.ymd(),
      });
      toast(amount > 0 ? `اتضافت ${amount} نقطة` : `اتخصمت ${-amount} نقطة`);
    };
    $$("[data-delp]").forEach(
      (b) =>
        (b.onclick = async () =>
          (await ask("مسح النقط", "هتمسح السطر ده من سجل النقط؟", "مسح")) &&
          C.op("points.delete", { id: b.dataset.delp })),
    );
  }

  function visitsPane(y) {
    const all = rows("visits")
      .filter((v) => v.youth_id === y.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    const month = monthFilter(
        "vis",
        all.map((v) => v.date),
      ),
      list = all.filter((v) => month.match(v.date));
    $("#pane").innerHTML =
      `${C.canEdit(y) ? `<form class="card" id="visit"><h3>تسجيل افتقاد</h3><select name="type">${Object.entries(VISITS).filter(([k]) => k !== "walk" || extended()).map(([k, l]) => opt(k, l, "home")).join("")}</select><input name="notes" placeholder="ملاحظات" maxlength="800"><button class="btn">تسجيل بتاريخ النهارده</button></form>` : ""}
      <div class="card">${month.html}${
        list.length
          ? table(
              ["التاريخ", "النوع", "ملاحظات", "الخادم", ""],
              list
                .map(
                  (v) =>
                    `<tr><th>${niceDate(v.date)}</th><td><span class="badge">${esc(VISITS[v.type] || VISITS.home)}</span></td><td class="wrap">${esc(v.notes)}</td><td>${esc(C.userName(v.by))}</td><td>${C.isAdmin() || v.by === C.me.id ? `<button class="x" data-delv="${esc(v.id)}" aria-label="مسح">${icon("trash")}</button>` : ""}</td></tr>`,
                )
                .join(""),
            )
          : empty("مفيش افتقاد في الفترة دي", "home")
      }</div>`;
    const vf = $("#visit");
    if (vf)
      vf.onsubmit = (e) => {
        e.preventDefault();
        const f = formData(vf);
        dirty = false;
        document.activeElement?.blur();
        C.op("visit.add", { id: C.uid(), youth_id: y.id, date: C.ymd(), ...f });
        toast("الافتقاد اتسجل");
      };
    $$("[data-delv]").forEach(
      (b) =>
        (b.onclick = async () =>
          (await ask("مسح الافتقاد", "هتمسح الافتقاد ده؟", "مسح")) &&
          C.op("visit.delete", { id: b.dataset.delv })),
    );
  }

  function confessionPane(y, att) {
    const list = att.filter((a) => a.confession);
    $("#pane").innerHTML = `<div class="card"><div class="info"><small>أب الاعتراف</small><span>${esc(y.confession_father || "غير مسجل")}</span></div>
        <div class="info"><small>آخر اعتراف</small><span>${list.length ? niceDate(list[0].date) : "غير مسجل"}</span></div></div>
      <form class="card" id="confess"><h3>تسجيل اعتراف</h3><label>التاريخ<input type="date" name="date" value="${C.ymd()}" max="${C.ymd()}" required></label><button class="btn">تسجيل</button></form>
      <div class="card">${list.length ? table(["التاريخ", ""], list.map((a) => `<tr><th>${niceDate(a.date)}</th><td><button class="x" data-delc="${a.date}" aria-label="مسح">${icon("trash")}</button></td></tr>`).join("")) : empty("مفيش اعترافات مسجلة", "check")}</div>`;
    $("#confess").onsubmit = (e) => {
      e.preventDefault();
      const { date } = formData(e.target);
      dirty = false;
      document.activeElement?.blur();
      C.op("attendance.set", { youth_id: y.id, date, confession: true });
      toast("الاعتراف اتسجل");
    };
    $$("[data-delc]").forEach((b) => (b.onclick = async () => (await ask("مسح", "هتمسح تسجيل الاعتراف ده؟", "مسح")) && C.op("attendance.set", { youth_id: y.id, date: b.dataset.delc, confession: false })));
  }

  function privatePane(y) {
    const flags = C.data().special[y.id] || {};
    const list = rows("specialNotes").filter((n) => n.youth_id === y.id).sort((a, b) => b.date.localeCompare(a.date));
    const box = (k, label) => `<label class="check"><input type="checkbox" data-flag="${k}" ${flags[k] ? "checked" : ""}><span>${label}</span></label>`;
    $("#pane").innerHTML = `<div class="warn-box">${icon("lock")}<span>المعلومات دي بيشوفها <b>أمين الخدمة والخادم المسئول</b> بس.</span></div>
      <div class="card"><div class="checks">${box("special_case", "حالة خاصة")}${box("lords_brother", "إخوة رب")}</div></div>
      <form class="card" id="private"><h3>إضافة متابعة</h3><textarea name="text" rows="3" maxlength="3000" placeholder="آخر التطورات" required></textarea><button class="btn">حفظ بتاريخ النهارده</button></form>
      <div class="card">${list.length ? list.map((n) => `<div class="log"><div class="grow"><small>${niceDate(n.date)} · ${esc(C.userName(n.by))}</small><p>${esc(n.text)}</p></div>${C.isAdmin() || n.by === C.me.id ? `<button class="x" data-dels="${esc(n.id)}" aria-label="مسح">${icon("trash")}</button>` : ""}</div>`).join("") : empty("مفيش متابعات لسه", "doc")}</div>`;
    $$("[data-flag]").forEach((c) => (c.onchange = () => { document.activeElement?.blur(); C.op("special.set", { id: y.id, [c.dataset.flag]: c.checked }); }));
    $("#private").onsubmit = (e) => {
      e.preventDefault();
      const { text } = formData(e.target);
      if (!text.trim()) return;
      dirty = false;
      document.activeElement?.blur();
      C.op("special.note", { id: C.uid(), youth_id: y.id, date: C.ymd(), text: text.trim() });
      toast("المتابعة اتحفظت");
    };
    $$("[data-dels]").forEach((b) => (b.onclick = async () => (await ask("مسح المتابعة", "هتمسح المتابعة دي؟", "مسح")) && C.op("special.delete", { id: b.dataset.dels })));
  }

  function infoPane(y) {
    const line = (label, value) =>
      value
        ? `<div class="info"><small>${label}</small><span>${esc(value)}</span></div>`
        : "";
    const tel = (label, n) =>
      n
        ? `<div class="info"><small>${label}</small><span dir="ltr">${esc(n)}</span><span class="note-actions">${contact(n)}</span></div>`
        : "";
    $("#pane").innerHTML =
      `<div class="card">${tel("موبايل المخدوم", y.phone)}${tel("موبايل الأب", y.father_phone)}${tel("موبايل الأم", y.mother_phone)}${line("العنوان", y.address)}${line("تاريخ الميلاد", y.birthdate && niceDate(y.birthdate))}${line("رتبة الشموسية", y.deacon_rank)}${line("الأمراض", y.illnesses)}${line("المواهب", y.talent)}${line("ملاحظات", y.notes)}${line("أب الاعتراف", y.confession_father)}${line("أصدقاؤه المقربين", y.close_friends)}${line("شغل الأب", y.father_job)}${line("شغل الأم", y.mother_job)}${line("الإخوة", siblings(y).map((x) => x.name + (x.stage ? " — " + x.stage : "")).join("، "))}
      ${y.gps_location ? `<a class="btn ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${enc(y.gps_location)}">${icon("pin")} فتح الخريطة</a>` : ""}</div>
      ${C.isAdmin() ? `<button class="btn ghost warn" id="del">${icon("trash")} حذف المخدوم</button>` : ""}`;
    const del = $("#del");
    if (del)
      del.onclick = async () => {
        if (await ask("حذف المخدوم", `هتحذف ${y.name}؟`, "حذف")) {
          go("#/youth");
          C.op("youth.delete", { id: y.id });
        }
      };
  }

  /* ---------- إضافة وتعديل ---------- */
  /* تصغير الصورة عشان تدخل في خلية الشيت */
  async function shrink(file) {
    const url = URL.createObjectURL(file),
      img = new Image();
    await new Promise((ok, no) => {
      img.onload = ok;
      img.onerror = no;
      img.src = url;
    });
    const size = 240,
      side = Math.min(img.width, img.height),
      c = document.createElement("canvas");
    c.width = c.height = size;
    c.getContext("2d").drawImage(
      img,
      (img.width - side) / 2,
      (img.height - side) / 2,
      side,
      side,
      0,
      0,
      size,
      size,
    );
    URL.revokeObjectURL(url);
    return c.toDataURL("image/jpeg", 0.6);
  }

  function youthForm(id) {
    const y = id
      ? C.data().youth[id]
      : {
          grade: C.me.grade || C.GRADES[0],
          servant_id: C.me.role === "servant" ? C.me.id : "",
        };
    if (!y || (id && !C.canEdit(y))) {
      main.innerHTML = empty("ليس لديك صلاحية التعديل", "lock");
      return;
    }
    const servants = C.data().users.filter((u) => u.active !== false);
    const inp = (name, label, type = "text", extra = "") =>
      `<label>${label}<input name="${name}" type="${type}" value="${esc(y[name])}" ${extra}></label>`;
    main.innerHTML = `<form>
      <div class="card"><h3>البيانات الأساسية</h3>${inp("name", "الاسم", "text", 'required maxlength="100"')}<label>المرحلة${gradeSelect("grade", y.grade)}</label>
      <label>الخادم المسؤول<select name="servant_id" ${id && !C.isAdmin() ? "disabled" : ""}>${opt("", "غير محدد", y.servant_id)}${servants.map((u) => opt(u.id, u.name + (u.grade ? " — " + u.grade : ""), y.servant_id)).join("")}</select></label>${inp("birthdate", "تاريخ الميلاد", "date")}
      <label>رتبة الشموسية<select name="deacon_rank">${opt("", "غير محدد", y.deacon_rank)}${RANKS.map((r) => opt(r, r, y.deacon_rank)).join("")}</select></label>
      <label>صورة<input type="file" id="photo" accept="image/*"></label></div>
      <div class="card"><h3>التواصل والعنوان</h3>${inp("phone", "موبايل المخدوم", "tel")}${inp("father_phone", "موبايل الأب", "tel")}${inp("mother_phone", "موبايل الأم", "tel")}
      ${inp("address", "العنوان")}${inp("gps_location", "موقع البيت GPS", "text", "readonly")}<button type="button" class="btn ghost" id="gps">${icon("pin")} خد الموقع الحالي</button></div>
      ${extended() ? `<div class="card"><h3>الأسرة والخدمة</h3>${inp("confession_father", "أب الاعتراف")}${inp("close_friends", "أصدقاؤه المقربين")}${inp("father_job", "شغل الأب")}${inp("mother_job", "شغل الأم")}
      <label>الإخوة</label><div id="siblings">${siblings(y).map(siblingRow).join("")}</div><button type="button" class="btn ghost" id="addsib">+ إضافة أخ أو أخت</button></div>` : ""}
      <div class="card"><h3>معلومات إضافية</h3><label>الأمراض أو الحالة الصحية<input name="illnesses" value="${esc(y.illnesses)}" maxlength="500" placeholder="سيبها فاضية لو مفيش"></label>${inp("talent", "المواهب")}${inp("notes", "ملاحظات")}</div>
      <button class="btn save">حفظ</button></form>`;
    const bindSiblings = () => $$(".sib-del").forEach((b) => (b.onclick = () => { b.parentElement.remove(); dirty = true; }));
    bindSiblings();
    if ($("#addsib")) $("#addsib").onclick = () => { $("#siblings").insertAdjacentHTML("beforeend", siblingRow()); dirty = true; bindSiblings(); };
    let photo;
    $("#photo").onchange = async (e) => {
      if (e.target.files[0]) {
        try {
          photo = await shrink(e.target.files[0]);
          toast("الصورة جاهزة");
        } catch {
          toast("الصورة دي مش مدعومة", "err");
        }
      }
    };
    $("#gps").onclick = () =>
      navigator.geolocation.getCurrentPosition(
        (p) =>
          ($("[name=gps_location]").value =
            `${p.coords.latitude.toFixed(6)},${p.coords.longitude.toFixed(6)}`),
        () => toast("تعذر تحديد الموقع", "err"),
      );
    $("form").onsubmit = async (e) => {
      e.preventDefault();
      const f = formData(e.target);
      if ($("#siblings")) {
        const list = $$(".sibling").map((r) => ({ name: $(".sib-name", r).value.trim(), stage: $(".sib-stage", r).value })).filter((x) => x.name);
        f.siblings = list.length ? JSON.stringify(list) : "";
      }
      if (photo) f.photo = photo;
      f.name = f.name.trim();
      if (!f.name) return;
      dirty = false;
      const nid = id || C.uid();
      if (id) {
        const changes = Object.fromEntries(
          Object.entries(f).filter(([k, v]) => v !== (y[k] || "")),
        );
        if (Object.keys(changes).length)
          await C.op("youth.update", { id, ...changes });
      } else await C.op("youth.add", { id: nid, ...f });
      toast("اتحفظ");
      go("#/youth/" + enc(nid));
    };
  }

  /* ---------- QR ---------- */
  function qrCanvas(y, px = 8) {
    const q = qrcode(0, "M");
    q.addData("YS1:" + y.id);
    q.make();
    const n = q.getModuleCount(),
      m = 4,
      c = document.createElement("canvas");
    c.width = (n + 2 * m) * px;
    c.height = c.width + 6 * px;
    const g = c.getContext("2d");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "#000";
    for (let r = 0; r < n; r++)
      for (let k = 0; k < n; k++)
        if (q.isDark(r, k)) g.fillRect((k + m) * px, (r + m) * px, px, px);
    g.direction = "rtl";
    g.textAlign = "center";
    g.font = `bold ${3 * px}px Cairo, sans-serif`;
    g.fillText(y.name, c.width / 2, c.width + 2 * px, c.width - 2 * px);
    return c;
  }
  function showQr(y) {
    const d = $("#dialog"),
      c = qrCanvas(y);
    d.innerHTML =
      '<div class="center"></div><p class="muted center">المخدوم يصوره بموبايله</p><button class="btn" id="save">حفظ / مشاركة</button><button class="btn ghost" id="close">إغلاق</button>';
    $("div", d).append(c);
    $("#close").onclick = () => d.close();
    $("#save").onclick = () =>
      c.toBlob(async (blob) => {
        const file = new File([blob], "qr.png", { type: "image/png" });
        if (navigator.canShare?.({ files: [file] })) {
          try {
            await navigator.share({ files: [file] });
          } catch {
            /* المستخدم قفل المشاركة */
          }
          return;
        }
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "qr.png";
        a.click();
      });
    d.showModal();
  }
  function cardsView() {
    main.innerHTML = `<div class="noprint">${scopeTabs()}${searchBox()}<button class="btn" id="print">${icon("print")} طباعة</button></div><div class="cards" id="list"></div>`;
    const draw = () => {
      const l = $("#list");
      l.innerHTML = "";
      filtered().forEach((y) => l.append(qrCanvas(y, 5)));
    };
    draw();
    bindFilters(draw);
    $("#print").onclick = () => print();
  }

  function scanView() {
    main.innerHTML = `${segmented(
      "mode",
      [
        ["open", "فتح الصفحة"],
        ["meeting", "حضور اجتماع"],
        ["liturgy", "حضور قداس"],
      ],
      ui.scanMode,
    )}
      <div class="scanner"><video id="cam" playsinline muted></video><span class="frame"></span></div><p id="msg" class="center">وجّه الكاميرا على الكود</p><div id="scanned"></div>`;
    onSeg("mode", (v) => {
      ui.scanMode = v;
      $$("[data-mode]").forEach((b) =>
        b.classList.toggle("on", b.dataset.mode === v),
      );
    });
    const video = $("#cam"),
      canvas = document.createElement("canvas"),
      g = canvas.getContext("2d", { willReadFrequently: true });
    let stream,
      timer,
      stopped = false,
      lastCode = "",
      lastAt = 0;
    cleanup = () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
    const tick = () => {
      if (stopped) return;
      if (video.videoWidth) {
        const scale = Math.min(1, 640 / video.videoWidth);
        canvas.width = video.videoWidth * scale;
        canvas.height = video.videoHeight * scale;
        g.drawImage(video, 0, 0, canvas.width, canvas.height);
        const found = jsQR(
          g.getImageData(0, 0, canvas.width, canvas.height).data,
          canvas.width,
          canvas.height,
        );
        if (found && (found.data !== lastCode || Date.now() - lastAt > 4000)) {
          lastCode = found.data;
          lastAt = Date.now();
          onScanned(found.data);
        }
      }
      timer = setTimeout(tick, 150);
    };
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "environment" } })
      .then((s) => {
        if (stopped) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        video.srcObject = s;
        video.play();
        tick();
      })
      .catch(() => ($("#msg").textContent = "اسمح للتطبيق باستخدام الكاميرا"));
  }
  function onScanned(text) {
    const id = text.startsWith("YS1:") ? text.slice(4) : "";
    const y = C.data().youth[id];
    if (!y || y.deleted) return toast("كود غير معروف (جرب مزامنة)", "err");
    navigator.vibrate?.(80);
    if (ui.scanMode === "open") {
      ui.date = C.ymd();
      go("#/youth/" + enc(id));
      return;
    }
    C.op("attendance.set", {
      youth_id: id,
      date: C.ymd(),
      [ui.scanMode]: true,
    });
    toast(`تم تسجيل ${y.name}`);
    $("#scanned")?.insertAdjacentHTML(
      "afterbegin",
      youthRow(y, "اتسجل دلوقتي", '<span class="badge ok">✓</span>'),
    );
  }
  window.onScanned = onScanned;

  /* ---------- التقارير والخدام ---------- */
  const reportTable = (list, month) =>
    list.length
      ? table(
          ["أسبوع", ...REPORT.map((f) => f[1]), "ملاحظات"],
          list
            .map(
              (r) =>
                `<tr><th>${niceDate(r.week_start)}</th>${REPORT.map(([k]) => `<td>${mark(r[k])}</td>`).join("")}<td class="wrap">${esc(r.notes)}</td></tr>`,
            )
            .join(""),
        )
      : empty(
          month.value === "all" ? "مفيش تقارير" : "مفيش تقارير في الشهر ده",
          "doc",
        );

  function reportView(uid) {
    const me =
      (C.isAdmin() && C.data().users.find((u) => u.id === uid)) || C.me;
    const ws = (me.id !== C.me.id && ui.week) || weekStart(),
      r = C.data().reports[me.id + "_" + ws] || {};
    const mine = rows("reports")
      .filter((x) => x.user_id === me.id)
      .sort((a, b) => b.week_start.localeCompare(a.week_start));
    const month = monthFilter(
      "rep",
      mine.map((x) => x.week_start),
    );
    main.innerHTML = `<form class="card"><h3>${me.id !== C.me.id ? esc(me.name) + " · " : ""}أسبوع ${niceDate(ws)}</h3><div class="checks">${[
      ["prepared_lesson", "حضرت الدرس"],
      ["liturgy", "حضرت القداس"],
      ["communion", "اتناولت"],
      ["meeting", "حضرت الاجتماع"],
    ]
      .map(
        ([k, l]) =>
          `<label class="check"><input type="checkbox" name="${k}" ${r[k] ? "checked" : ""}><span>${l}</span></label>`,
      )
      .join("")}</div>
      <label>ملاحظات<textarea name="notes" rows="3" maxlength="1500">${esc(r.notes)}</textarea></label><button class="btn">حفظ</button></form>
      <div class="card"><h3>التقارير السابقة</h3>${month.html}${reportTable(
        mine.filter((x) => month.match(x.week_start)),
        month,
      )}</div>`;
    bindMonth();
    $("form").onsubmit = async (e) => {
      e.preventDefault();
      const f = formData(e.target);
      dirty = false;
      await C.op("report.save", {
        user_id: me.id,
        week_start: ws,
        notes: f.notes,
        ...Object.fromEntries(REPORT.map(([k]) => [k, k in f])),
      });
      toast("التقرير اتحفظ");
      go(me.id === C.me.id ? "#/home" : "#/reports");
    };
  }
  function reportsView() {
    if (!C.isAdmin()) return homeView();
    const ws = ui.week || weekStart();
    const servants = C.data().users.filter(
      (u) => u.active !== false && u.role === "servant",
    );
    const sent = servants.filter(
      (u) => C.data().reports[u.id + "_" + ws],
    ).length;
    main.innerHTML = `<label>الأسبوع (من السبت)<input type="date" id="week" value="${ws}"></label><p class="muted">أرسل التقرير ${sent} من ${servants.length}</p>${
      servants.length
        ? table(
            [
              "الخادم",
              ...REPORT.map((f) => f[1]),
              "أولاده",
              "متغيبين",
              "ملاحظات",
            ],
            servants
              .map((u) => {
                const r = C.data().reports[u.id + "_" + ws],
                  mine = C.youth().filter((y) => y.servant_id === u.id);
                return `<tr><th><a href="#/report/${enc(u.id)}">${esc(u.name)}</a><small>${esc(u.grade)}</small></th>${r ? REPORT.map(([k]) => `<td>${mark(r[k])}</td>`).join("") : `<td colspan="4"><span class="badge bad">لم يرسل</span></td>`}<td>${mine.length}</td><td>${C.absent(mine, ABSENT_WEEKS).length}</td><td class="wrap">${esc(r?.notes)}</td></tr>`;
              })
              .join(""),
          )
        : empty("لا يوجد خدام")
    }`;
    $("#week").onchange = (e) => {
      ui.week = weekStart(asDate(e.target.value || weekStart()));
      route();
    };
  }

  function usersView() {
    if (!C.isAdmin()) return homeView();
    main.innerHTML = `<div class="grid">${C.data()
      .users.map(
        (u) =>
          `<a class="row" href="#/user/${enc(u.id)}">${avatar({ name: u.name || "؟", grade: u.grade })}<span class="grow"><b>${esc(u.name)}</b><small>${esc(u.grade || "بدون مرحلة")} · ${C.youth().filter((y) => y.servant_id === u.id).length} مخدوم</small></span><span class="badge ${u.active === false ? "bad" : u.role === "admin" ? "gold" : ""}">${u.active === false ? "موقوف" : u.role === "admin" ? "أمين خدمة" : "خادم"}</span></a>`,
      )
      .join(
        "",
      )}</div><a class="fab" href="#/user/new" aria-label="خادم جديد">${icon("plus")}</a>`;
  }
  function userForm(id) {
    if (!C.isAdmin()) return homeView();
    const isNew = id === "new";
    const u = isNew
      ? { role: "servant", active: true, grade: C.GRADES[0] }
      : C.data().users.find((x) => x.id === id);
    if (!u) return usersView();
    const mine = isNew ? [] : C.youth().filter((y) => y.servant_id === id);
    main.innerHTML = `<form class="card">
      <label>الاسم<input name="name" value="${esc(u.name)}" required></label><label>رقم التليفون (اسم الدخول)<input name="phone" value="${esc(u.phone)}" required></label>
      <label>الإيميل (للتقرير الأسبوعي)<input name="email" type="email" value="${esc(u.email)}"></label>
      <label>الدور<select name="role">${opt("servant", "خادم", u.role)}${opt("admin", "أمين خدمة", u.role)}</select></label><label>المرحلة${gradeSelect("grade", u.grade, "بدون")}</label>
      <label>${isNew ? "باسورد (6 على الأقل)" : "باسورد جديد (سيبه فاضي لو مش هتغيره)"}<input name="password" type="password" autocomplete="new-password" minlength="6" ${isNew ? "required" : ""}></label>
      <label class="check"><input type="checkbox" name="active" ${u.active !== false ? "checked" : ""}><span>الحساب شغال</span></label><button class="btn">حفظ</button></form>
      ${mine.length ? section(`المخدومين عنده (${mine.length})`) + `<div class="grid">${mine.map((y) => youthRow(y)).join("")}</div>` : ""}`;
    $("form").onsubmit = async (e) => {
      e.preventDefault();
      const f = formData(e.target);
      f.active = "active" in f;
      dirty = false;
      await C.op("user.save", { id: isNew ? C.uid() : id, ...f });
      toast("هيتحفظ مع المزامنة");
      go("#/users");
    };
  }

  /* ---------- المزيد والمزامنة والحساب ---------- */
  const item = (href, ic, title, text) =>
    `<a class="row" href="${href}"><span class="menu-ic">${icon(ic)}</span><span class="grow"><b>${title}</b><small>${text}</small></span></a>`;
  function moreView() {
    main.innerHTML = `${section("الخدمة")}${item("#/report", "doc", "تقريري الأسبوعي", "تسجيل ومراجعة تقاريرك")}${item("#/cards", "qr", "كروت QR", "طباعة كروت المخدومين")}${item("#/alerts", "bell", "التنبيهات", "الغياب وأعياد الميلاد والتقارير")}
      ${C.isAdmin() ? section("الإدارة") + item("#/users", "users", "الخدام", "إضافة وتعديل الحسابات") + item("#/reports", "doc", "تقارير الخدام", "متابعة أسبوعية") : ""}
      ${section("الحساب")}${item("#/sync", "sync", "المزامنة", C.state.outbox.length ? `${C.state.outbox.length} مستني الرفع` : "كل حاجة مرفوعة")}${item("#/account", "lock", "الحساب", "الباسورد وتسجيل الخروج")}`;
  }
  function syncView() {
    const s = C.state;
    main.innerHTML = `<div class="stats three">${stat(s.outbox.length, "مستني الرفع", "sync", "blue")}${stat(s.failed.length, "مرفوض", "alert", "red")}${stat(navigator.onLine ? "متصل" : "أوفلاين", "الإنترنت", "check", navigator.onLine ? "green" : "amber")}</div>
      <div class="card"><p>آخر مزامنة: ${s.lastSync ? new Date(s.lastSync).toLocaleString(locale) : "لم تتم"}</p>${C.lastError ? `<p class="err">${esc(C.lastError)}</p>` : ""}
        <button class="btn" id="sync">${icon("sync")} مزامنة دلوقتي</button><button class="btn ghost" id="full">تحميل كل البيانات من جديد</button></div>
      ${s.failed.length ? `<div class="card"><h3>عمليات السيرفر رفضها</h3>${s.failed.map((f) => `<p class="err">${esc(f.error)} — ${esc(C.data().youth[f.data.youth_id || f.data.id]?.name || f.data.name || f.type)}</p>`).join("")}<button class="btn ghost" id="clear">تمام، امسح القايمة</button></div>` : ""}`;
    $("#sync").onclick = async () => {
      await C.sync();
      C.lastError || !navigator.onLine
        ? toast(C.lastError || "مفيش نت", "err")
        : toast("تمت المزامنة");
    };
    $("#full").onclick = async () => {
      await C.sync(true);
      toast(C.lastError || "تمام", C.lastError ? "err" : "ok");
    };
    const clr = $("#clear");
    if (clr) clr.onclick = () => C.clearFailed();
  }
  function accountView() {
    const me = C.me;
    main.innerHTML = `<div class="profile">${avatar({ name: me.name, grade: me.grade }, "lg")}<h2>${esc(me.name)}</h2><p>${C.isAdmin() ? "أمين الخدمة" : "خادم"}${me.grade ? " · " + esc(me.grade) : ""}</p></div>
      <form class="card" id="pw"><h3>تغيير الباسورد</h3><input name="old" type="password" placeholder="الحالي" autocomplete="current-password" required><input name="password" type="password" placeholder="الجديد" autocomplete="new-password" minlength="6" required><button class="btn">تغيير</button></form>
      <button class="btn ghost warn" id="out">${icon("out")} تسجيل خروج</button>`;
    $("#pw").onsubmit = async (e) => {
      e.preventDefault();
      if (!navigator.onLine) return toast("تغيير الباسورد محتاج نت", "err");
      const before = C.state.failed.length,
        f = formData(e.target);
      e.target.reset();
      dirty = false;
      await C.op("password.change", f);
      await C.sync();
      if (C.state.failed.length > before)
        toast(C.state.failed.at(-1).error, "err");
      else toast(C.lastError || "الباسورد اتغير", C.lastError ? "err" : "ok");
    };
    $("#out").onclick = async () => {
      const n = C.state.outbox.length;
      if (
        !(await ask(
          "تسجيل خروج",
          n
            ? `فيه ${n} عملية لسه ما اترفعتش وهتضيع.`
            : "هتتمسح البيانات من الموبايل ده.",
          "خروج",
        ))
      )
        return;
      await C.logout();
      go("#/home");
      route();
    };
  }

  /* ---------- التنقل ---------- */
  const NAV = [
    ["home", "الرئيسية", "home"],
    ["youth", "المخدومين", "users"],
    ["scan", "Scan", "scan"],
    ["attendance", "الحضور", "check"],
    ["more", "المزيد", "grid"],
  ];
  const SIDE = [
    ["alerts", "التنبيهات", "bell"],
    ["report", "تقريري", "doc"],
    ["cards", "كروت QR", "qr"],
    ["users", "الخدام", "users", true],
    ["reports", "تقارير الخدام", "doc", true],
    ["sync", "المزامنة", "sync"],
    ["account", "الحساب وتسجيل الخروج", "out"],
  ];
  const TITLES = {
    home: "متابعة خدمة ثانوي",
    youth: "المخدومين",
    new: "مخدوم جديد",
    edit: "تعديل البيانات",
    attendance: "الحضور",
    scan: "Scan",
    more: "المزيد",
    alerts: "التنبيهات",
    report: "تقرير الأسبوع",
    reports: "تقارير الخدام",
    users: "الخدام",
    user: "بيانات الخادم",
    cards: "كروت QR",
    sync: "المزامنة",
    account: "الحساب",
  };
  const link = ([page, label, ic]) =>
    `<a href="#/${page}" data-page="${page}">${icon(ic)}<span>${label}</span></a>`;
  function chrome(page, arg) {
    const s = C.state,
      root = NAV.some((n) => n[0] === page) && !arg;
    $("#back").hidden = root;
    $("#syncnow").hidden = !C.isAdmin();
    $("#title").textContent =
      page === "youth" && arg ? "صفحة المخدوم" : TITLES[page] || TITLES.home;
    const el = $("#status");
    const [text, cls] = !navigator.onLine
      ? [`أوفلاين${s.outbox.length ? " · " + s.outbox.length : ""}`, "amber"]
      : s.outbox.length
        ? [`بيرفع ${s.outbox.length}`, "blue"]
        : C.lastError
          ? ["مشكلة مزامنة", "red"]
          : ["متزامن", "green"];
    el.textContent = text;
    el.className = cls;
    const n = alerts().filter((a) => a.type !== "birthday").length;
    $("#badge").textContent = n > 99 ? "99+" : n;
    $("#badge").hidden = !n;
    $("#nav").innerHTML =
      NAV.map(link).join("") +
      `<div class="side-only">${SIDE.filter((x) => !x[3] || C.isAdmin())
        .map(link)
        .join("")}</div>`;
    $$("#nav a").forEach((a) =>
      a.classList.toggle("on", a.dataset.page === page),
    );
  }
  function route() {
    cleanup?.();
    cleanup = null;
    const s = C.state,
      [, page = "home", arg] = location.hash.split("/");
    const logged = !!(s.me && s.token && !s.needLogin);
    document.body.classList.toggle("logged", logged);
    $("#nav").hidden = $("#top").hidden = !logged;
    if (!logged) return loginView();
    const id = arg && decodeURIComponent(arg);
    chrome(page, id);
    (
      ({
        home: homeView,
        youth: () => (id ? youthView(id) : youthListView()),
        new: () => youthForm(),
        edit: () => youthForm(id),
        attendance: attendanceView,
        scan: scanView,
        cards: cardsView,
        alerts: alertsView,
        report: () => reportView(id),
        reports: reportsView,
        users: usersView,
        user: () => userForm(id),
        more: moreView,
        sync: syncView,
        account: accountView,
      })[page] || homeView
    )();
  }
  /* تحديث الشاشة بعد تغير البيانات من غير ما نمسح حاجة المستخدم بيكتبها */
  function refresh() {
    const s = C.state,
      [, page = "home", arg] = location.hash.split("/");
    if (s.needLogin && !$(".login")) return route();
    if (!s.me || $(".login")) return;
    chrome(page, arg);
    if (
      dirty ||
      $("#dialog").open ||
      ["scan", "new", "edit", "user", "report", "cards"].includes(page)
    )
      return;
    if (
      main.contains(document.activeElement) &&
      document.activeElement.matches(
        "input:not([type=date]):not([type=checkbox]), textarea, select",
      )
    )
      return;
    const y = scrollY;
    route();
    scrollTo(0, y);
  }

  C.init().then(() => {
    C.onChange(refresh);
    main.addEventListener("input", (e) => {
      if (e.target.closest("form")) dirty = true;
    });
    $("#syncnow").onclick = async (e) => {
      const btn = e.currentTarget;
      if (!navigator.onLine) return toast("مفيش نت", "err");
      btn.disabled = true;
      btn.classList.add("spin");
      await C.sync(true);
      btn.disabled = false;
      btn.classList.remove("spin");
      toast(C.lastError || "تمت المزامنة", C.lastError ? "err" : "ok");
    };
    $("#back").onclick = () =>
      history.length > 1 ? history.back() : go("#/home");
    addEventListener("hashchange", () => {
      ui.search = "";
      dirty = false;
      if ($("#dialog").open) $("#dialog").close();
      route();
      scrollTo(0, 0);
    });
    addEventListener("online", () => {
      C.sync();
      refresh();
    });
    addEventListener("offline", refresh);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) C.sync();
    });
    setInterval(() => C.sync(), 120000);
    route();
    C.sync();
    navigator.storage?.persist?.();
  });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
})();
