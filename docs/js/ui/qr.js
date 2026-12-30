import { $ } from "../shared/dom.js";

export function qrCanvas(y, px = 8) {
  const q = qrcode(0, "M");
  q.addData("YS1:" + y.id);
  q.make();
  const n = q.getModuleCount(),
    m = 4,
    c = document.createElement("canvas");
  c.width = (n + 2 * m) * px;
  c.height = c.width + 6 * px;
  const g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#000";
  for (let r = 0; r < n; r++)
    for (let k = 0; k < n; k++)
      if (q.isDark(r, k)) g.fillRect((k + m) * px, (r + m) * px, px, px);
  g.direction = "rtl";
  g.textAlign = "center";
  g.font = `bold ${3 * px}px Cairo, sans-serif`;
  g.fillText(y.name, c.width / 2, c.width + 2 * px, c.width - 2 * px);
  return c;
}

export function showQr(y) {
  const d = $("#dialog"),
    c = qrCanvas(y);
  d.innerHTML =
    '<div class="center"></div><p class="muted center">المخدوم يصوره بموبايله</p><button class="btn" id="save">حفظ / مشاركة</button><button class="btn ghost" id="close">إغلاق</button>';
  $("div", d).append(c);
  $("#close").onclick = () => d.close();
  $("#save").onclick = () =>
    c.toBlob(async (blob) => {
      const file = new File([blob], "qr.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
        } catch {
          /* المستخدم قفل المشاركة */
        }
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "qr.png";
      a.click();
    });
  d.showModal();
}
