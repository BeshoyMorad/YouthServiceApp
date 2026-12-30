import { $, $$, enc, esc, main } from "../../shared/dom.js";
import { C } from "../../core/index.js";
import { RANKS, STAGES } from "../../shared/constants.js";
import { empty } from "../../ui/components.js";
import { extended, siblings } from "../../shared/data.js";
import { formData, gradeSelect, opt } from "../../shared/forms.js";
import { go } from "../../shared/nav.js";
import { icon } from "../../shared/icons.js";
import { setDirty } from "../../shared/state.js";
import { toast } from "../../ui/feedback.js";

const siblingRow = (s = {}) =>
  `<div class="sibling"><input class="sib-name" placeholder="الاسم" maxlength="60" value="${esc(s.name)}"><select class="sib-stage" aria-label="السنة الدراسية">${opt("", "السنة", s.stage)}${STAGES.map((g) => opt(g, g, s.stage)).join("")}</select><button type="button" class="x sib-del" aria-label="مسح">✕</button></div>`;

async function shrink(file) {
  const url = URL.createObjectURL(file),
    img = new Image();
  await new Promise((ok, no) => {
    img.onload = ok;
    img.onerror = no;
    img.src = url;
  });
  const size = 240,
    side = Math.min(img.width, img.height),
    c = document.createElement("canvas");
  c.width = c.height = size;
  c.getContext("2d").drawImage(
    img,
    (img.width - side) / 2,
    (img.height - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size,
  );
  URL.revokeObjectURL(url);
  return c.toDataURL("image/jpeg", 0.6);
}

export function youthForm(id) {
  const y = id
    ? C.data().youth[id]
    : {
        grade: C.me.grade || C.GRADES[0],
        servant_id: C.me.role === "servant" ? C.me.id : "",
      };
  if (!y || (id && !C.canEdit(y))) {
    main.innerHTML = empty("ليس لديك صلاحية التعديل", "lock");
    return;
  }
  const servants = C.data().users.filter((u) => u.active !== false);
  const inp = (name, label, type = "text", extra = "") =>
    `<label>${label}<input name="${name}" type="${type}" value="${esc(y[name])}" ${extra}></label>`;
  main.innerHTML = `<form>
      <div class="card"><h3>البيانات الأساسية</h3>${inp("name", "الاسم", "text", 'required maxlength="100"')}<label>المرحلة${gradeSelect("grade", y.grade)}</label>
      <label>الخادم المسؤول<select name="servant_id" ${id && !C.isAdmin() ? "disabled" : ""}>${opt("", "غير محدد", y.servant_id)}${servants.map((u) => opt(u.id, u.name + (u.grade ? " — " + u.grade : ""), y.servant_id)).join("")}</select></label>${inp("birthdate", "تاريخ الميلاد", "date")}
      <label>رتبة الشموسية<select name="deacon_rank">${opt("", "غير محدد", y.deacon_rank)}${RANKS.map((r) => opt(r, r, y.deacon_rank)).join("")}</select></label>
      <label>صورة<input type="file" id="photo" accept="image/*"></label></div>
      <div class="card"><h3>التواصل والعنوان</h3>${inp("phone", "موبايل المخدوم", "tel")}${inp("father_phone", "موبايل الأب", "tel")}${inp("mother_phone", "موبايل الأم", "tel")}
      ${inp("address", "العنوان")}${inp("gps_location", "موقع البيت GPS", "text", "readonly")}<button type="button" class="btn ghost" id="gps">${icon("pin")} خد الموقع الحالي</button></div>
      ${
        extended()
          ? `<div class="card"><h3>الأسرة والخدمة</h3>${inp("confession_father", "أب الاعتراف")}${inp("close_friends", "أصدقاؤه المقربين")}${inp("father_job", "شغل الأب")}${inp("mother_job", "شغل الأم")}
      <label>الإخوة</label><div id="siblings">${siblings(y).map(siblingRow).join("")}</div><button type="button" class="btn ghost" id="addsib">+ إضافة أخ أو أخت</button></div>`
          : ""
      }
      <div class="card"><h3>معلومات إضافية</h3><label>الأمراض أو الحالة الصحية<input name="illnesses" value="${esc(y.illnesses)}" maxlength="500" placeholder="سيبها فاضية لو مفيش"></label>${inp("talent", "المواهب")}${inp("notes", "ملاحظات")}</div>
      <button class="btn save">حفظ</button></form>`;
  const bindSiblings = () =>
    $$(".sib-del").forEach(
      (b) =>
        (b.onclick = () => {
          b.parentElement.remove();
          setDirty(true);
        }),
    );
  bindSiblings();
  if ($("#addsib"))
    $("#addsib").onclick = () => {
      $("#siblings").insertAdjacentHTML("beforeend", siblingRow());
      setDirty(true);
      bindSiblings();
    };
  let photo;
  $("#photo").onchange = async (e) => {
    if (e.target.files[0]) {
      try {
        photo = await shrink(e.target.files[0]);
        toast("الصورة جاهزة");
      } catch {
        toast("الصورة دي مش مدعومة", "err");
      }
    }
  };
  $("#gps").onclick = () =>
    navigator.geolocation.getCurrentPosition(
      (p) =>
        ($("[name=gps_location]").value =
          `${p.coords.latitude.toFixed(6)},${p.coords.longitude.toFixed(6)}`),
      () => toast("تعذر تحديد الموقع", "err"),
    );
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    const f = formData(e.target);
    if ($("#siblings")) {
      const list = $$(".sibling")
        .map((r) => ({
          name: $(".sib-name", r).value.trim(),
          stage: $(".sib-stage", r).value,
        }))
        .filter((x) => x.name);
      f.siblings = list.length ? JSON.stringify(list) : "";
    }
    if (photo) f.photo = photo;
    f.name = f.name.trim();
    if (!f.name) return;
    setDirty(false);
    const nid = id || C.uid();
    if (id) {
      const changes = Object.fromEntries(
        Object.entries(f).filter(([k, v]) => v !== (y[k] || "")),
      );
      if (Object.keys(changes).length)
        await C.op("youth.update", { id, ...changes });
    } else await C.op("youth.add", { id: nid, ...f });
    toast("اتحفظ");
    go("#/youth/" + enc(nid));
  };
}
