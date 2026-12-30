import { C } from "../../core/index.js";
import { avatar } from "../../ui/components.js";
import { enc, esc, main } from "../../shared/dom.js";
import { homeView } from "../home.js";
import { icon } from "../../shared/icons.js";

export function usersView() {
  if (!C.isAdmin()) return homeView();
  main.innerHTML = `<div class="grid">${C.data()
    .users.map(
      (u) =>
        `<a class="row" href="#/user/${enc(u.id)}">${avatar({ name: u.name || "؟", grade: u.grade })}<span class="grow"><b>${esc(u.name)}</b><small>${esc(u.grade || "بدون مرحلة")} · ${C.youth().filter((y) => y.servant_id === u.id).length} مخدوم</small></span><span class="badge ${u.active === false ? "bad" : u.role === "admin" ? "gold" : ""}">${u.active === false ? "موقوف" : u.role === "admin" ? "أمين خدمة" : "خادم"}</span></a>`,
    )
    .join(
      "",
    )}</div><a class="fab" href="#/user/new" aria-label="خادم جديد">${icon("plus")}</a>`;
}
