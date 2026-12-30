import { $, esc, main } from "../../shared/dom.js";
import { C } from "../../core/index.js";
import { icon } from "../../shared/icons.js";
import { locale } from "../../shared/format.js";
import { stat } from "../../ui/components.js";
import { toast } from "../../ui/feedback.js";

export function syncView() {
  const s = C.state;
  main.innerHTML = `<div class="stats three">${stat(s.outbox.length, "مستني الرفع", "sync", "blue")}${stat(s.failed.length, "مرفوض", "alert", "red")}${stat(navigator.onLine ? "متصل" : "أوفلاين", "الإنترنت", "check", navigator.onLine ? "green" : "amber")}</div>
      <div class="card"><p>آخر مزامنة: ${s.lastSync ? new Date(s.lastSync).toLocaleString(locale) : "لم تتم"}</p>${C.lastError ? `<p class="err">${esc(C.lastError)}</p>` : ""}
        <button class="btn" id="sync">${icon("sync")} مزامنة دلوقتي</button><button class="btn ghost" id="full">تحميل كل البيانات من جديد</button></div>
      ${s.failed.length ? `<div class="card"><h3>عمليات السيرفر رفضها</h3>${s.failed.map((f) => `<p class="err">${esc(f.error)} — ${esc(C.data().youth[f.data.youth_id || f.data.id]?.name || f.data.name || f.type)}</p>`).join("")}<button class="btn ghost" id="clear">تمام، امسح القايمة</button></div>` : ""}`;
  $("#sync").onclick = async () => {
    await C.sync();
    C.lastError || !navigator.onLine
      ? toast(C.lastError || "مفيش نت", "err")
      : toast("تمت المزامنة");
  };
  $("#full").onclick = async () => {
    await C.sync(true);
    toast(C.lastError || "تمام", C.lastError ? "err" : "ok");
  };
  const clr = $("#clear");
  if (clr) clr.onclick = () => C.clearFailed();
}
