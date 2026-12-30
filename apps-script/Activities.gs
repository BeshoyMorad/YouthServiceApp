/* الأنشطة والمشتركين والدفعات */
function activity_(get, aid) {
  var a = get('Activities').get(clean_(aid, 80));
  need_(a && !a.deleted, 'النشاط غير موجود');
  return a;
}
function paid_(get, aid, yid) {
  return get('Payments').rows.reduce(function (s, p) { return !p.deleted && p.activity_id === aid && p.youth_id === yid ? s + p.amount : s; }, 0);
}
// نفس حسبة التطبيق: أيام حضور المخدوم على الأيام اللي اتسجل فيها حضور في الفترة
function eligible_(get, a, yid, waived) {
  var today = Utilities.formatDate(new Date(), SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'yyyy-MM-dd');
  var to = a.date < today ? a.date : today;
  var list = get('Attendance').rows.filter(function (x) { return x.date >= a.eval_from && x.date <= to; });
  var pct = function (kind) {
    var days = {}, n = 0;
    list.forEach(function (x) { if (x[kind]) { days[x.date] = 1; if (x.youth_id === yid) n++; } });
    var total = Object.keys(days).length;
    return total ? Math.round(n / total * 100) : 100;
  };
  return pct('liturgy') >= a.liturgy_pct && (waived || pct('meeting') >= a.meeting_pct);
}

function activityOps_(c) {
  var d = c.d, id = c.id, me = c.me, get = c.get, admin = c.admin, youth = c.youth;

  switch (c.type) {
    case 'activity.save': {
      need_(admin, 'الأنشطة لأمين الخدمة بس');
      need_(id && clean_(d.name) && isDate_(d.date) && isDate_(d.eval_from) && d.eval_from <= d.date, 'بيانات النشاط ناقصة');
      var act = get('Activities').get(id) || { id: id, created_by: me.id, deleted: false };
      act.name = clean_(d.name, 120);
      act.type = clean_(d.type, 30);
      act.date = d.date;
      act.eval_from = d.eval_from;
      act.price = Math.max(0, Number(d.price) || 0);
      ['liturgy_pct', 'meeting_pct'].forEach(function (k) { act[k] = Math.min(100, Math.max(0, Number(d[k]) || 0)); });
      act.installments = d.installments === true;
      get('Activities').save(act);
      return;
    }
    case 'activity.delete': {
      need_(admin, 'الأنشطة لأمين الخدمة بس');
      var ad = get('Activities').get(id);
      need_(ad);
      ad.deleted = true;
      get('Activities').save(ad);
      return;
    }
    case 'participant.add': {   // أي خادم يضيف المستوفي، والاستثناء للأمين
      var aa = activity_(get, d.activity_id);
      var yj = youth(clean_(d.youth_id, 80));
      var pid = aa.id + '_' + yj.id;
      var old = get('Participants').get(pid);
      if (old && !old.deleted) return;
      var waived = d.meeting_waived === true;
      need_(!waived || (admin && yj.grade === GRADES[2]), 'استثناء الاجتماع لتالتة ثانوي ومن الأمين بس');
      var reason = clean_(d.exception_reason, 200);
      var ok = eligible_(get, aa, yj.id, waived);
      need_(ok || (admin && reason), 'المخدوم مش مستوفي نسبة الانتظام');
      get('Participants').save({ id: pid, activity_id: aa.id, youth_id: yj.id, exception_reason: ok ? '' : reason, meeting_waived: waived, added_by: me.id, deleted: false });
      return;
    }
    case 'participant.delete': {
      var pt = get('Participants').get(id);
      need_(pt);
      need_(admin || pt.added_by === me.id);
      need_(!paid_(get, pt.activity_id, pt.youth_id), 'امسح الدفعات الأول');
      pt.deleted = true;
      get('Participants').save(pt);
      return;
    }
    case 'payment.add': {       // أي خادم يسجل دفعة باسمه
      if (get('Payments').get(id)) return;
      var ap = activity_(get, d.activity_id);
      var yid2 = clean_(d.youth_id, 80);
      var pp = get('Participants').get(ap.id + '_' + yid2);
      need_(pp && !pp.deleted, 'المخدوم مش مشترك في النشاط');
      var amount = Number(d.amount);
      need_(id && amount > 0 && isDate_(d.date), 'المبلغ غير صحيح');
      need_(amount <= ap.price - paid_(get, ap.id, yid2) + 0.001, 'المبلغ أكبر من المتبقي (يمكن خادم تاني سجل الدفعة)');
      get('Payments').save({ id: id, activity_id: ap.id, youth_id: yid2, amount: amount, date: d.date, by: me.id, deleted: false });
      return;
    }
    case 'payment.delete': {
      need_(admin, 'مسح الدفعات لأمين الخدمة بس');
      var pm = get('Payments').get(id);
      need_(pm);
      pm.deleted = true;
      get('Payments').save(pm);
      return;
    }
    default:
      need_(false, 'عملية غير معروفة');
  }
}
