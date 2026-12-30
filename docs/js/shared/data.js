import { C } from "../core/index.js";

/* الحقول الجديدة بتظهر بس بعد تحديث السيرفر، عشان ما تضيعش بيانات */
export const extended = () => C.state.api >= 2;

export const siblings = (y) => {
  try {
    const list = JSON.parse(y.siblings || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

export const rows = (t) => Object.values(C.data()[t]).filter((r) => !r.deleted);

export const myScope = () =>
  C.isAdmin() ? C.youth() : C.youth().filter((y) => y.servant_id === C.me.id);
