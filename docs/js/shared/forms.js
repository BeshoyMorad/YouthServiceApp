import { C } from "../core/index.js";
import { esc } from "./dom.js";

export const formData = (f) => Object.fromEntries(new FormData(f));

export const opt = (value, label, current) =>
  `<option value="${esc(value)}" ${value === current ? "selected" : ""}>${esc(label)}</option>`;

export const gradeSelect = (name, current, blank) =>
  `<select name="${name}">${blank ? opt("", blank, current) : ""}${C.GRADES.map((g) => opt(g, g, current)).join("")}</select>`;
