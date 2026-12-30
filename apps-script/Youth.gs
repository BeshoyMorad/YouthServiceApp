/* المخدومين: البيانات والحضور والنقط والافتقاد والمتابعة الخاصة */
function youthFields_(target, f) {
  YOUTH_FIELDS.forEach(function (k) {
    if (f[k] !== undefined) target[k] = clean_(f[k], MAX_LEN[k] || 500);
  });
  need_(target.name, 'الاسم مطلوب');
  need_(GRADES.indexOf(target.grade) >= 0, 'المرحلة غير صحيحة');
}

function youthOps_(c) {
  var d = c.d, id = c.id, me = c.me, get = c.get, admin = c.admin, youth = c.youth;

  switch (c.type) {
    case 'youth.add': {
      var old = get('Youth').get(id);
      if (old) { need_(old.created_by === me.id || admin, 'كود مكرر'); return; }
      need_(id, 'كود ناقص');
      var y = { id: id, created_by: me.id, created_at: Date.now(), deleted: false };
      youthFields_(y, d);
      get('Youth').save(y);
      return;
    }
    case 'youth.update': {
      var cur = youth(id);
      need_(canEdit_(me, cur), 'المخدوم من مرحلة تانية');
      var copy = JSON.parse(JSON.stringify(cur));
      youthFields_(copy, d);
      // الخادم المسئول بيحدد مين يشوف المتابعة الخاصة، فالأمين بس يغيره
      need_(admin || copy.servant_id === cur.servant_id, 'تغيير الخادم المسئول للأمين بس');
      get('Youth').save(copy);
      return;
    }
    case 'youth.delete': {
      need_(admin);
      var gone = youth(id);
      gone.deleted = true;
      get('Youth').save(gone);
      return;
    }
    case 'attendance.set': {   // أي خادم. بيغير الخانات المبعوتة بس
      var who = youth(clean_(d.youth_id, 80));
      need_(isDate_(d.date), 'تاريخ غير صحيح');
      var aid = who.id + '_' + d.date;
      var a = get('Attendance').get(aid) || { id: aid, youth_id: who.id, date: d.date, liturgy: false, meeting: false, communion: false, confession: false, behavior: '' };
      ['liturgy', 'meeting', 'communion', 'confession'].forEach(function (k) {
        if (d[k] !== undefined) a[k] = d[k] === true;
      });
      if (d.behavior !== undefined) {
        need_(canEdit_(me, who), 'ملاحظات السلوك لخدام المرحلة فقط');
        a.behavior = clean_(d.behavior);
      }
      a.by = me.id;
      get('Attendance').save(a);
      return;
    }
    case 'points.add': {       // أي خادم
      if (get('Points').get(id)) return;
      var yp = youth(clean_(d.youth_id, 80));
      var amount = Math.round(Number(d.amount));
      need_(id && amount && Math.abs(amount) <= 10000, 'عدد النقط غير صحيح');
      need_(isDate_(d.date), 'تاريخ غير صحيح');
      get('Points').save({ id: id, youth_id: yp.id, amount: amount, reason: clean_(d.reason), date: d.date, by: me.id, deleted: false });
      return;
    }
    case 'points.delete': {
      var p = get('Points').get(id);
      need_(p, 'السطر غير موجود');
      need_(admin || p.by === me.id);
      p.deleted = true;
      get('Points').save(p);
      return;
    }
    case 'visit.add': {
      if (get('Visits').get(id)) return;
      var yv = youth(clean_(d.youth_id, 80));
      need_(canEdit_(me, yv), 'المخدوم من مرحلة تانية');
      need_(id && isDate_(d.date), 'بيانات الافتقاد ناقصة');
      get('Visits').save({ id: id, youth_id: yv.id, type: ['home', 'phone', 'walk'].indexOf(d.type) >= 0 ? d.type : 'home', date: d.date, notes: clean_(d.notes, 1000), by: me.id, deleted: false });
      return;
    }
    case 'visit.delete': {
      var v = get('Visits').get(id);
      need_(v, 'الافتقاد غير موجود');
      need_(admin || v.by === me.id);
      v.deleted = true;
      get('Visits').save(v);
      return;
    }
    case 'special.set': {
      var sy = youth(id);
      need_(canPrivate_(me, sy));
      var sp = get('Special').get(id) || { id: id, special_case: false, lords_brother: false };
      if (d.special_case !== undefined) sp.special_case = d.special_case === true;
      if (d.lords_brother !== undefined) sp.lords_brother = d.lords_brother === true;
      get('Special').save(sp);
      return;
    }
    case 'special.note': {
      if (get('SpecialNotes').get(id)) return;
      var ny = youth(clean_(d.youth_id, 80));
      need_(canPrivate_(me, ny));
      need_(id && isDate_(d.date) && clean_(d.text), 'اكتب المتابعة');
      get('SpecialNotes').save({ id: id, youth_id: ny.id, date: d.date, text: clean_(d.text, 3000), by: me.id, deleted: false });
      return;
    }
    case 'special.delete': {
      var note = get('SpecialNotes').get(id);
      need_(note);
      need_(canPrivate_(me, youth(note.youth_id)) && (admin || note.by === me.id));
      note.deleted = true;
      get('SpecialNotes').save(note);
      return;
    }
    default:
      need_(false, 'عملية غير معروفة');
  }
}
