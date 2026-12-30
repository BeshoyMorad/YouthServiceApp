export const $ = (s, el = document) => el.querySelector(s);

export const $$ = (s, el = document) => [...el.querySelectorAll(s)];

export const esc = (v) =>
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

export const enc = encodeURIComponent;

export const main = $("#main");
