/* CSV بعلامة UTF-8 عشان Excel يقرا العربي، ومن غير ما أي خانة تتنفذ كمعادلة */
const csvCell = (v) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
};

export const csv = (title, parts) =>
  "\ufeff" +
  [[title], ...parts.flatMap((p) => [[], [p.title], p.head, ...p.rows])]
    .map((r) => r.map(csvCell).join(","))
    .join("\r\n");

export async function download(name, text) {
  const file = new File([text], name, { type: "text/csv" });
  if (
    /iPhone|iPad|Android/i.test(navigator.userAgent) &&
    navigator.canShare?.({ files: [file] })
  ) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if (e.name === "AbortError") return;
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
