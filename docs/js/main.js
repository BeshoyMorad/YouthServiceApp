import { $, main } from "./shared/dom.js";
import { C } from "./core/index.js";
import { go, route, setRenderer } from "./shared/nav.js";
import { onScanned } from "./pages/scan.js";
import { refresh, renderPage } from "./router.js";
import { setDirty, ui } from "./shared/state.js";
import { toast } from "./ui/feedback.js";

// للاختبارات ولقراءة QR يدوياً
window.Core = C;
window.onScanned = onScanned;

setRenderer(renderPage);

C.init().then(() => {
  C.onChange(refresh);
  main.addEventListener("input", (e) => {
    if (e.target.closest("form")) setDirty(true);
  });
  $("#syncnow").onclick = async (e) => {
    const btn = e.currentTarget;
    if (!navigator.onLine) return toast("مفيش نت", "err");
    btn.disabled = true;
    btn.classList.add("spin");
    await C.sync(true);
    btn.disabled = false;
    btn.classList.remove("spin");
    toast(C.lastError || "تمت المزامنة", C.lastError ? "err" : "ok");
  };
  $("#back").onclick = () =>
    history.length > 1 ? history.back() : go("#/home");
  addEventListener("hashchange", () => {
    ui.search = "";
    setDirty(false);
    if ($("#dialog").open) $("#dialog").close();
    route();
    scrollTo(0, 0);
  });
  addEventListener("online", () => {
    C.sync();
    refresh();
  });
  addEventListener("offline", refresh);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) C.sync();
  });
  setInterval(() => C.sync(), 120000);
  route();
  C.sync();
  navigator.storage?.persist?.();
});
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
