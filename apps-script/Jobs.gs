/* مهام بتتشغل لوحدها أو مرة واحدة */
function weeklyReport() {
  var tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  var day = function (ms) { return Utilities.formatDate(new Date(ms), tz, 'yyyy-MM-dd'); };
  var users = table_('Users').rows;
  var youth = table_('Youth').rows.filter(function (y) { return !y.deleted; });
  var last = {};
  table_('Attendance').rows.forEach(function (a) {
    if (a.meeting && (!last[a.youth_id] || a.date > last[a.youth_id])) last[a.youth_id] = a.date;
  });
  var limit = day(Date.now() - ABSENT_WEEKS * 7 * 864e5);
  var names = {};
  users.forEach(function (u) { names[u.id] = u.name; });

  var lines = ['المتغيبين عن الاجتماع من ' + ABSENT_WEEKS + ' أسابيع أو أكتر:'];
  GRADES.forEach(function (g) {
    var absent = youth.filter(function (y) {
      return y.grade === g && (last[y.id] || (y.created_at ? day(y.created_at) : '')) <= limit;
    });
    lines.push('', g + ' (' + absent.length + ')');
    absent.forEach(function (y) {
      lines.push('- ' + y.name + ' | آخر حضور: ' + (last[y.id] || 'لم يسجل') + ' | الخادم: ' + (names[y.servant_id] || 'غير محدد'));
    });
  });

  var since = day(Date.now() - 7 * 864e5);
  var sent = {};
  table_('Reports').rows.forEach(function (r) { if (r.week_start >= since) sent[r.user_id] = true; });
  var missing = users.filter(function (u) { return u.active && !sent[u.id]; });
  lines.push('', 'خدام لم يُسجل تقريرهم هذا الأسبوع: ' + (missing.map(function (u) { return u.name; }).join('، ') || 'لا يوجد'));

  var week = [];
  for (var i = 0; i < 7; i++) week.push(day(Date.now() + i * 864e5).slice(5));
  var birthdays = youth.filter(function (y) { return y.birthdate && week.indexOf(y.birthdate.slice(5)) >= 0; });
  lines.push('', 'أعياد ميلاد الأسبوع: ' + (birthdays.map(function (y) { return y.name + ' (' + y.birthdate.slice(5) + ')'; }).join('، ') || 'لا يوجد'));

  users.filter(function (u) { return u.active && u.role === 'admin' && u.email; }).forEach(function (u) {
    MailApp.sendEmail(u.email, 'تقرير خدمة ثانوي الأسبوعي', lines.join('\n'));
  });
}

/* ---------- اختياري: نقل بيانات الشيت القديم ----------
 * حط ID الشيت القديم وشغّل الدالة مرة واحدة بعد setup().
 */
function importOldData() {
  var OLD_SHEET_ID = '';
  if (!OLD_SHEET_ID) throw new Error('اكتب OLD_SHEET_ID الأول');
  var old = SpreadsheetApp.openById(OLD_SHEET_ID);
  var rows = function (name) {
    var sh = old.getSheetByName(name);
    if (!sh) return [];
    var v = sh.getDataRange().getValues(), h = v.shift();
    return v.map(function (line) {
      var o = {};
      h.forEach(function (k, i) { o[k] = read_(k, line[i]); });
      return o;
    }).filter(function (o) { return o.id; });
  };
  var youth = table_('Youth'), att = table_('Attendance'), visits = table_('Visits');
  rows('Youth').forEach(function (y) {
    if (youth.get(y.id) || GRADES.indexOf(y.grade) < 0) return;
    var n = { id: y.id, created_by: 'import', created_at: Date.now(), deleted: false };
    YOUTH_FIELDS.forEach(function (k) { n[k] = y[k] || ''; });
    n.servant_id = '';   // الخدام هيتضافوا من جديد وتوزع عليهم الأولاد
    n.photo = /^data:image/.test(y.photo_url || '') && y.photo_url.length < 45000 ? y.photo_url : '';
    youth.save(n);
  });
  rows('Youth_Logs').forEach(function (l) {
    var id = l.youth_id + '_' + l.date;
    if (att.get(id)) return;
    att.save({ id: id, youth_id: l.youth_id, date: l.date, liturgy: l.liturgy, meeting: l.meeting, communion: l.communion, confession: l.confession, behavior: l.behavior || '', by: 'import' });
  });
  rows('Visits').forEach(function (v) {
    if (visits.get(v.id)) return;
    visits.save({ id: v.id, youth_id: v.youth_id, type: v.type, date: v.date, notes: v.notes || '', by: 'import', deleted: false });
  });
}
