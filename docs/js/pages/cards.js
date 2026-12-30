import { $, main } from "../shared/dom.js";
import {
  bindFilters,
  filtered,
  scopeTabs,
  searchBox,
} from "./youth/filters.js";
import { icon } from "../shared/icons.js";
import { qrCanvas } from "../ui/qr.js";

export function cardsView() {
  main.innerHTML = `<div class="noprint">${scopeTabs()}${searchBox()}<button class="btn" id="print">${icon("print")} طباعة</button></div><div class="cards" id="list"></div>`;
  const draw = () => {
    const l = $("#list");
    l.innerHTML = "";
    filtered().forEach((y) => l.append(qrCanvas(y, 5)));
  };
  draw();
  bindFilters(draw);
  $("#print").onclick = () => print();
}
