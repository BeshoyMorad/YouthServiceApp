import { C } from "../core/index.js";

export const ui = {
  pay: "all",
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

/* cleanup: يقفل الكاميرا عند ترك الشاشة، dirty: فيه فورم بيتكتب */
export let cleanup = null;
export let dirty = false;
export const setCleanup = (fn) => (cleanup = fn);
export const setDirty = (v) => (dirty = v);
