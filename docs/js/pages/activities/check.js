import { $, $$, enc, esc, main } from "../../shared/dom.js";
import { C } from "../../core/index.js";
import { activity, evaluate, participants } from "./shared.js";
import { avatar } from "../../ui/components.js";
import { go } from "../../shared/nav.js";
import { icon } from "../../shared/icons.js";
import { norm } from "../../shared/format.js";
import { setCleanup, setDirty } from "../../shared/state.js";
import { startCamera } from "../../ui/camera.js";
import { toast } from "../../ui/feedback.js";

/* فحص المخدوم بالاسم أو QR قبل ما يطلع */
export function checkView(id) {
  const a = activity(id);
  if (!a) return go("#/activities");
  main.innerHTML = `<p class="center muted">${esc(a.name)}</p><div class="pair"><input type="search" id="q" placeholder="اكتب اسم الولد"><button class="btn ghost narrow" id="camera">${icon("scan")} QR</button></div>
      <div id="scanbox" hidden><div class="scanner"><video id="cam" playsinline muted></video><span class="frame"></span></div><p id="msg" class="center">وجّه الكاميرا على الكود</p></div><div id="matches" class="grid"></div><div id="result"></div>`;
  let stop = null;
  const stopCamera = () => {
    stop?.();
    stop = null;
    $("#scanbox") && ($("#scanbox").hidden = true);
  };
  setCleanup(stopCamera);
  const show = (yid) => {
    stopCamera();
    $("#matches").innerHTML = "";
    result(a, yid);
  };
  $("#camera").onclick = () => {
    if (stop) return stopCamera();
    $("#scanbox").hidden = false;
    $("#result").innerHTML = "";
    stop = startCamera($("#cam"), (text) => {
      const yid = text.startsWith("YS1:") ? text.slice(4) : "";
      const y = C.data().youth[yid];
      if (!y || y.deleted) return toast("كود غير معروف (جرب مزامنة)", "bad");
      navigator.vibrate?.(80);
      show(yid);
    });
  };
  $("#q").oninput = (e) => {
    setDirty(false);
    const q = norm(e.target.value);
    $("#result").innerHTML = "";
    $("#matches").innerHTML = q
      ? C.youth()
          .filter((y) => norm(y.name).includes(q))
          .slice(0, 8)
          .map(
            (y) =>
              `<button type="button" class="row pick" data-y="${esc(y.id)}">${avatar(y, "sm")}<span class="grow"><b>${esc(y.name)}</b><small>${esc(y.grade)}</small></span></button>`,
          )
          .join("")
      : "";
    $$("[data-y]").forEach((b) => (b.onclick = () => show(b.dataset.y)));
  };
}

function result(a, yid) {
  const y = C.data().youth[yid],
    pid = a.id + "_" + yid;
  const joined = participants(a.id).some((p) => p.youth_id === yid);
  const third = y.grade === C.GRADES[2];
  let waived = false;
  const draw = () => {
    const r = evaluate(a, yid, waived);
    const line = (label, s, ok, need, skip) =>
      `<div class="info"><small>${label} (المطلوب ${need}%)</small><span>${s.total ? `${s.pct}% · ${s.n} من ${s.total}` : "مفيش أيام متسجلة في الفترة"}</span><span class="badge ${ok ? "ok" : "bad"}">${skip ? "مستثنى" : ok ? "✓" : "✗"}</span></div>`;
    const add = joined
      ? `<a class="btn ghost" href="#/participant/${enc(pid)}">مشترك بالفعل · عرض الدفع</a>`
      : r.ok
        ? `<button class="btn success" id="add">إضافة للنشاط</button>`
        : C.isAdmin()
          ? `<label>سبب الاستثناء<input id="reason" maxlength="200"></label><button class="btn" id="add">إضافة كاستثناء</button>`
          : `<p class="muted center">لو فيه ظرف، أمين الخدمة يقدر يضيفه استثناء.</p>`;
    $("#result").innerHTML =
      `<div class="card"><a class="card-head" href="#/youth/${enc(yid)}">${avatar(y)}<span class="grow"><b>${esc(y.name)}</b><small>${esc(y.grade)}</small></span></a>
        ${y.illnesses ? `<div class="warn-box">${icon("alert")}<span><b>أمراض / حالة صحية:</b> ${esc(y.illnesses)}</span></div>` : ""}
        <h3 class="center ${r.ok ? "yes" : "neg"}">${r.ok ? "يقدر يطلع ✓" : "مش مستوفي النسبة ✗"}</h3>
        ${line("القداسات", r.liturgy, r.okL, a.liturgy_pct)}${line("الاجتماعات", r.meeting, r.okM, a.meeting_pct, waived)}
        ${C.isAdmin() && third && !joined ? `<label class="check"><input type="checkbox" id="waive" ${waived ? "checked" : ""}><span>من غير حساب حضور الاجتماع (تالتة ثانوي)</span></label>` : ""}
        ${add}</div>`;
    const w = $("#waive");
    if (w)
      w.onchange = () => {
        waived = w.checked;
        draw();
      };
    const b = $("#add");
    if (b)
      b.onclick = async () => {
        const reason = $("#reason")?.value.trim() || "";
        if (!r.ok && !reason) return toast("اكتب سبب الاستثناء", "bad");
        setDirty(false);
        document.activeElement?.blur();
        await C.op("participant.add", {
          id: pid,
          activity_id: a.id,
          youth_id: yid,
          exception_reason: r.ok ? "" : reason,
          meeting_waived: waived,
        });
        toast(`${y.name} اتضاف`);
        result(a, yid);
      };
  };
  draw();
}
