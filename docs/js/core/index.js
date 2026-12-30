import { GRADES, TABLES, emptyState } from "./config.js";
import { emit, getView, onChange, persist, setState, state } from "./store.js";
import { getLastError, sync } from "./sync.js";
import { loadState } from "./storage.js";
import { login, logout } from "./auth.js";
import { uid, ymd } from "./utils.js";

/* واجهة طبقة البيانات اللي بتستخدمها الشاشات */
export const C = {
  GRADES,
  uid,
  ymd,
  async init() {
    setState({ ...emptyState(), ...(await loadState()) });
    // بعد تحديث فيه جداول جديدة: نحمل كل البيانات من جديد (العمليات المستنية زي ما هي)
    TABLES.filter((t) => !state.base[t]).forEach((t) => {
      state.base[t] = {};
      state.since = 0;
    });
  },
  onChange,
  get state() {
    return state;
  },
  get me() {
    return state.me;
  },
  get lastError() {
    return getLastError();
  },
  data: getView,
  login,
  logout,
  sync,
  isAdmin: () => state.me?.role === "admin",
  canEdit: (y) =>
    state.me?.role === "admin" ||
    (!!state.me?.grade && y.grade === state.me.grade),

  canPrivate: (y) =>
    state.me?.role === "admin" ||
    (!!y.servant_id && y.servant_id === state.me?.id),

  async op(type, data) {
    state.outbox.push({ opId: uid(), type, data, at: Date.now() });
    await persist();
    emit();
    sync();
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
