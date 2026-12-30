import { TABLES, emptyState } from "./config.js";
import { applyLocal } from "./apply.js";
import { saveState } from "./storage.js";

/* حالة التطبيق في الذاكرة + العرض = بيانات السيرفر + العمليات المستنية */
export let state = emptyState();
let view = null;
const listeners = [];
export const onChange = (f) => listeners.push(f);
export const setState = (next) => {
  state = next;
  view = null;
};
export const persist = () => saveState(state);
export const emit = () => {
  view = null;
  listeners.forEach((f) => f());
};
export function getView() {
  if (view) return view;
  const v = { users: state.users.map((u) => ({ ...u })) };
  TABLES.forEach((t) => (v[t] = { ...state.base[t] }));
  state.outbox.forEach((op) => applyLocal(v, op, state.me));
  return (view = v);
}
