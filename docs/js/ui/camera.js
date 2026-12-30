import { $ } from "../shared/dom.js";

/* يشغل الكاميرا ويقرا QR، ويرجع دالة الإيقاف */
export function startCamera(video, onCode) {
  const canvas = document.createElement("canvas"),
    g = canvas.getContext("2d", { willReadFrequently: true });
  let stream,
    timer,
    stopped = false,
    lastCode = "",
    lastAt = 0;
  const tick = () => {
    if (stopped) return;
    if (video.videoWidth) {
      const scale = Math.min(1, 640 / video.videoWidth);
      canvas.width = video.videoWidth * scale;
      canvas.height = video.videoHeight * scale;
      g.drawImage(video, 0, 0, canvas.width, canvas.height);
      const found = jsQR(
        g.getImageData(0, 0, canvas.width, canvas.height).data,
        canvas.width,
        canvas.height,
      );
      if (found && (found.data !== lastCode || Date.now() - lastAt > 4000)) {
        lastCode = found.data;
        lastAt = Date.now();
        onCode(found.data);
      }
    }
    if (!stopped) timer = setTimeout(tick, 150);
  };
  navigator.mediaDevices
    ?.getUserMedia({ video: { facingMode: "environment" } })
    .then((s) => {
      if (stopped) return s.getTracks().forEach((t) => t.stop());
      stream = s;
      video.srcObject = s;
      video.play();
      tick();
    })
    .catch(() => ($("#msg").textContent = "اسمح للتطبيق باستخدام الكاميرا"));
  return () => {
    stopped = true;
    clearTimeout(timer);
    stream?.getTracks().forEach((t) => t.stop());
  };
}
