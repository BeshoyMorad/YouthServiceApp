import { $, $$, enc, main } from "../shared/dom.js";
import { C } from "../core/index.js";
import { go } from "../shared/nav.js";
import { onSeg, segmented, youthRow } from "../ui/components.js";
import { setCleanup, ui } from "../shared/state.js";
import { startCamera } from "../ui/camera.js";
import { toast } from "../ui/feedback.js";

export function scanView() {
  main.innerHTML = `${segmented(
    "mode",
    [
      ["open", "فتح الصفحة"],
      ["meeting", "حضور اجتماع"],
      ["liturgy", "حضور قداس"],
    ],
    ui.scanMode,
  )}
      <div class="scanner"><video id="cam" playsinline muted></video><span class="frame"></span></div><p id="msg" class="center">وجّه الكاميرا على الكود</p><div id="scanned"></div>`;
  onSeg("mode", (v) => {
    ui.scanMode = v;
    $$("[data-mode]").forEach((b) =>
      b.classList.toggle("on", b.dataset.mode === v),
    );
  });
  setCleanup(startCamera($("#cam"), (text) => onScanned(text)));
}

export function onScanned(text) {
  const id = text.startsWith("YS1:") ? text.slice(4) : "";
  const y = C.data().youth[id];
  if (!y || y.deleted) return toast("كود غير معروف (جرب مزامنة)", "err");
  navigator.vibrate?.(80);
  if (ui.scanMode === "open") {
    ui.date = C.ymd();
    go("#/youth/" + enc(id));
    return;
  }
  C.op("attendance.set", {
    youth_id: id,
    date: C.ymd(),
    [ui.scanMode]: true,
  });
  toast(`تم تسجيل ${y.name}`);
  $("#scanned")?.insertAdjacentHTML(
    "afterbegin",
    youthRow(y, "اتسجل دلوقتي", '<span class="badge ok">✓</span>'),
  );
}
