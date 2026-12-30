import { call, sync } from "./sync.js";
import { emit, persist, setState, state } from "./store.js";
import { emptyState } from "./config.js";

export async function login(phone, password) {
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
  if (state.me && state.me.id !== res.user.id) setState(emptyState()); // مستخدم تاني: ابدأ من نضيف
  Object.assign(state, {
    token: res.token,
    me: res.user,
    needLogin: false,
  });
  await persist();
  emit();
  await sync(true);
}
export async function logout() {
  setState(emptyState());
  await persist();
  emit();
}
