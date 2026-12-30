/* التخزين المحلي والمزامنة والصلاحيات */
(function () {
  const GRADES = ["أولى ثانوي", "تانية ثانوي", "تالتة ثانوي"];
  const NEEDED_API = 3; // أقل نسخة سكريبت تقدر تستقبل بيانات التطبيق ده
  const TABLES = ["youth", "attendance", "points", "visits", "reports", "special", "specialNotes", "activities", "participants", "payments"];
  const FULL = ["special", "specialNotes", "reports"]; // السيرفر بيبعتهم كاملين كل مرة
  const empty = () => ({
    token: "",
    me: null,
    needLogin: false,
    since: 0,
    lastSync: 0,
    users: [],
    base: Object.fromEntries(TABLES.map((t) => [t, {}])),
    outbox: [],
    failed: [],
  });
  let state = empty(),
    view = null,
    syncing = null,
    lastError = "";
  const listeners = [];

  const uid = () =>
    crypto.randomUUID
      ? crypto.randomUUID()
      : Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  const ymd = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  /* IndexedDB: مفتاح واحد فيه حالة التطبيق */
  let dbp;
  const db = () =>
    dbp ||
    (dbp = new Promise((ok, no) => {
      const r = indexedDB.open("youth-service", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("kv");
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    }));
  const idb = async (mode, fn) => {
    const d = await db();
    return new Promise((ok, no) => {
      const tx = d.transaction("kv", mode),
        req = fn(tx.objectStore("kv"));
      tx.oncomplete = () => ok(req.result);
      tx.onerror = tx.onabort = () => no(tx.error);
    });
  };
  const persist = () => idb("readwrite", (s) => s.put(state, "state"));
  const emit = () => {
    view = null;
    listeners.forEach((f) => f());
  };

  /* العرض = بيانات السيرفر + العمليات اللي لسه ما اترفعتش */
  function applyLocal(v, op) {
    const d = op.data,
      me = state.me;
    switch (op.type) {
      case "youth.add":
        v.youth[d.id] = { ...d, created_by: me.id, created_at: op.at };
        break;
      case "youth.update":
        if (v.youth[d.id]) v.youth[d.id] = { ...v.youth[d.id], ...d };
        break;
      case "youth.delete":
        if (v.youth[d.id]) v.youth[d.id] = { ...v.youth[d.id], deleted: true };
        break;
      case "attendance.set": {
        const id = d.youth_id + "_" + d.date;
        v.attendance[id] = {
          id,
          liturgy: false,
          meeting: false,
          communion: false,
          confession: false,
          behavior: "",
          ...v.attendance[id],
          ...d,
          by: me.id,
        };
        break;
      }
      case "points.add":
        v.points[d.id] = { ...d, by: me.id };
        break;
      case "visit.add":
        v.visits[d.id] = { ...d, by: me.id };
        break;
      case "points.delete":
        if (v.points[d.id])
          v.points[d.id] = { ...v.points[d.id], deleted: true };
        break;
      case "visit.delete":
        if (v.visits[d.id])
          v.visits[d.id] = { ...v.visits[d.id], deleted: true };
        break;
      case "report.save":
        v.reports[d.user_id + "_" + d.week_start] = {
          id: d.user_id + "_" + d.week_start,
          ...d,
        };
        break;
      case "special.set":
        v.special[d.id] = { special_case: false, lords_brother: false, ...v.special[d.id], ...d };
        break;
      case "special.note":
        v.specialNotes[d.id] = { ...d, by: me.id };
        break;
      case "special.delete":
        if (v.specialNotes[d.id]) v.specialNotes[d.id] = { ...v.specialNotes[d.id], deleted: true };
        break;
      case "activity.save":
        v.activities[d.id] = { created_by: me.id, ...v.activities[d.id], ...d };
        break;
      case "activity.delete":
        if (v.activities[d.id]) v.activities[d.id] = { ...v.activities[d.id], deleted: true };
        break;
      case "participant.add":
        v.participants[d.id] = { ...d, added_by: me.id, deleted: false };
        break;
      case "participant.delete":
        if (v.participants[d.id]) v.participants[d.id] = { ...v.participants[d.id], deleted: true };
        break;
      case "payment.add":
        v.payments[d.id] = { ...d, by: me.id, deleted: false };
        break;
      case "payment.delete":
        if (v.payments[d.id]) v.payments[d.id] = { ...v.payments[d.id], deleted: true };
        break;
      case "user.save": {
        const { password, ...u } = d;
        const i = v.users.findIndex((x) => x.id === u.id);
        if (i < 0) v.users.push(u);
        else v.users[i] = { ...v.users[i], ...u };
        break;
      }
    }
  }
  function getView() {
    if (view) return view;
    const v = { users: state.users.map((u) => ({ ...u })) };
    TABLES.forEach((t) => (v[t] = { ...state.base[t] }));
    state.outbox.forEach((op) => applyLocal(v, op));
    return (view = v);
  }

  async function call(body) {
    const url = window.APP_CONFIG.API_URL;
    if (!url) throw new Error("لينك السيرفر مش متسجل في config.js");
    const ctl = new AbortController(),
      timer = setTimeout(() => ctl.abort(), 45000);
    try {
      // text/plain عشان Apps Script ما يحتاجش CORS preflight
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(body),
        signal: ctl.signal,
      });
      return await res.json();
    } catch (e) {
      throw new Error("تعذر الاتصال بالسيرفر");
    } finally {
      clearTimeout(timer);
    }
  }

  async function runSync(full) {
    let again = true;
    while (again && state.token && !state.needLogin) {
      // لو السكريبت قديم ما نبعتش حاجة، عشان البيانات ما تضيعش
      const ready = state.api >= NEEDED_API;
      const ops = ready ? state.outbox.slice(0, 40) : [],
        token = state.token;
      const since = full ? 0 : state.since;
      const res = await call({
        action: "sync",
        token,
        since,
        ops: ops.map(({ opId, type, data }) => ({ opId, type, data })),
      });
      if (state.token !== token) return; // حصل تسجيل خروج أثناء الطلب
      if (!res.ok) {
        if (res.code === "AUTH") {
          state.needLogin = true;
          await persist();
          emit();
        }
        throw new Error(res.error || "خطأ من السيرفر");
      }
      const done = new Set();
      res.results.forEach((r) => {
        done.add(r.opId);
        const op = ops.find((o) => o.opId === r.opId);
        if (!r.ok && op)
          state.failed.push({
            ...op,
            // المحتوى الخاص ما يتخزنش في قايمة المرفوض
            data: op.type.startsWith("special.")
              ? { youth_id: op.data.youth_id || op.data.id }
              : { ...op.data, password: undefined, old: undefined },
            error: r.error,
          });
      });
      state.outbox = state.outbox.filter((o) => !done.has(o.opId));
      TABLES.forEach((t) => {
        if (!since || (FULL.includes(t) && res.data[t])) state.base[t] = {};
        (res.data[t] || []).forEach((row) => (state.base[t][row.id] = row));
      });
      state.users = res.data.users;
      state.api = res.api || 1;
      state.me = res.me;
      state.token = res.token;
      // هامش صغير عشان ما يفوتناش أي تعديل
      state.since = res.serverTime - 1000;
      state.lastSync = Date.now();
      await persist();
      emit();
      full = false;
      if (state.api < NEEDED_API && state.outbox.length)
        throw new Error("السيرفر محتاج تحديث السكريبت. بياناتك محفوظة على الموبايل.");
      again = (done.size > 0 || !ready) && state.api >= NEEDED_API && state.outbox.length > 0;
    }
  }

  const Core = {
    GRADES,
    uid,
    ymd,
    async init() {
      state = { ...empty(), ...(await idb("readonly", (s) => s.get("state"))) };
      // بعد تحديث فيه جداول جديدة: نحمل كل البيانات من جديد (العمليات المستنية زي ما هي)
      TABLES.filter((t) => !state.base[t]).forEach((t) => {
        state.base[t] = {};
        state.since = 0;
      });
      view = null;
    },
    onChange: (f) => listeners.push(f),
    get state() {
      return state;
    },
    get me() {
      return state.me;
    },
    get lastError() {
      return lastError;
    },
    data: getView,
    isAdmin: () => state.me?.role === "admin",
    canEdit: (y) =>
      state.me?.role === "admin" ||
      (!!state.me?.grade && y.grade === state.me.grade),

    canPrivate: (y) => state.me?.role === "admin" || (!!y.servant_id && y.servant_id === state.me?.id),

    async login(phone, password) {
      const res = await call({ action: "login", phone, password });
      if (!res.ok) throw new Error(res.error);
      if (
        state.me &&
        state.me.id !== res.user.id &&
        state.outbox.length &&
        !confirm(
          `فيه ${state.outbox.length} عملية لمستخدم تاني لسه ما اترفعتش وهتضيع. تكمل؟`,
        )
      )
        throw new Error("سجل دخول بالمستخدم السابق عشان ترفع عملياته");
      if (state.me && state.me.id !== res.user.id) state = empty(); // مستخدم تاني: ابدأ من نضيف
      Object.assign(state, {
        token: res.token,
        me: res.user,
        needLogin: false,
      });
      await persist();
      emit();
      await Core.sync(true);
    },
    async logout() {
      state = empty();
      await persist();
      emit();
    },

    async op(type, data) {
      state.outbox.push({ opId: uid(), type, data, at: Date.now() });
      await persist();
      emit();
      Core.sync();
    },
    sync(full) {
      if (syncing)
        return syncing.then(() =>
          state.outbox.length || full ? Core.sync(full) : undefined,
        );
      if (!state.token || !navigator.onLine) return Promise.resolve();
      syncing = runSync(full)
        .then(() => {
          lastError = "";
        })
        .catch((e) => {
          lastError = e.message;
        })
        .finally(() => {
          syncing = null;
          emit();
        });
      return syncing;
    },
    async clearFailed() {
      state.failed = [];
      await persist();
      emit();
    },

    /* استعلامات */
    youth: () =>
      Object.values(getView().youth)
        .filter((y) => !y.deleted)
        .sort((a, b) => a.name.localeCompare(b.name, "ar")),
    userName: (id) => getView().users.find((u) => u.id === id)?.name || "—",
    balance: (yid) =>
      Object.values(getView().points)
        .filter((p) => p.youth_id === yid && !p.deleted)
        .reduce((s, p) => s + p.amount, 0),
    lastMeeting(yid) {
      return (
        Object.values(getView().attendance)
          .filter((a) => a.youth_id === yid && a.meeting)
          .map((a) => a.date)
          .sort()
          .pop() || ""
      );
    },
    absent(list, weeks = 3) {
      const limit = ymd(new Date(Date.now() - weeks * 7 * 864e5));
      const last = {};
      Object.values(getView().attendance).forEach((a) => {
        if (a.meeting && (!last[a.youth_id] || a.date > last[a.youth_id]))
          last[a.youth_id] = a.date;
      });
      return list
        .map((y) => ({ youth: y, last: last[y.id] || "" }))
        .filter(
          (x) =>
            (x.last ||
              (x.youth.created_at ? ymd(new Date(x.youth.created_at)) : "")) <=
            limit,
        )
        .sort((a, b) => a.last.localeCompare(b.last));
    },
  };
  window.Core = Core;
})();
