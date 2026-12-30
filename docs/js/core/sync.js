import { FULL, NEEDED_API, TABLES } from "./config.js";
import { emit, persist, state } from "./store.js";

let syncing = null;
let lastError = "";
export const getLastError = () => lastError;
export async function call(body) {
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
      throw new Error(
        "السيرفر محتاج تحديث السكريبت. بياناتك محفوظة على الموبايل.",
      );
    again =
      (done.size > 0 || !ready) &&
      state.api >= NEEDED_API &&
      state.outbox.length > 0;
  }
}
export function sync(full) {
  if (syncing)
    return syncing.then(() =>
      state.outbox.length || full ? sync(full) : undefined,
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
}
