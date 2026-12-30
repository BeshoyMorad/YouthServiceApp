import { C } from "../core/index.js";

export const norm = (s) =>
  String(s || "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .trim()
    .toLowerCase();

export const locale = "ar-EG-u-nu-latn";

export const asDate = (d) => new Date(d + "T12:00");

export const niceDate = (d) =>
  d
    ? asDate(d).toLocaleDateString(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

export const dayName = (d) =>
  asDate(d).toLocaleDateString(locale, { weekday: "long" });

export const monthName = (m) =>
  asDate(m + "-01").toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
  });

export const thisMonth = () => C.ymd().slice(0, 7);

export const weekStart = (d = new Date()) => {
  const x = new Date(d);
  x.setDate(x.getDate() - ((x.getDay() + 1) % 7));
  return C.ymd(x);
};
