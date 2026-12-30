/**
 * متابعة خدمة ثانوي — سيرفر Google Apps Script
 * أول مرة: شغّل الدالة setup() من المحرر، وبعدها اعمل Deploy كـ Web app.
 * مفيش أي باسوردات أو مفاتيح مكتوبة في الكود.
 */
var GRADES = ['أولى ثانوي', 'تانية ثانوي', 'تالتة ثانوي'];
var ABSENT_WEEKS = 3;                 // يعتبر متغيب بعد كام أسبوع من غير اجتماع
var REPORT_DAY = 'SATURDAY';          // يوم إيميل التقرير
var REPORT_HOUR = 9;
var TOKEN_DAYS = 90;

var SCHEMA = {
  Special: ['id','special_case','lords_brother','updated_at'],
  SpecialNotes: ['id','youth_id','date','text','by','deleted','updated_at'],
  Users: ['id','name','phone','email','role','grade','active','salt','hash','ver','updated_at'],
  Youth: ['id','name','grade','servant_id','phone','father_phone','mother_phone','address','gps_location','birthdate','talent','notes','photo','created_by','created_at','deleted','updated_at',
    'confession_father','close_friends','father_job','mother_job','siblings','deacon_rank','illnesses'],
  Attendance: ['id','youth_id','date','liturgy','meeting','communion','confession','behavior','by','updated_at'],
  Points: ['id','youth_id','amount','reason','date','by','deleted','updated_at'],
  Visits: ['id','youth_id','type','date','notes','by','deleted','updated_at'],
  Reports: ['id','user_id','week_start','prepared_lesson','liturgy','communion','meeting','notes','updated_at',
    'servants_meeting','had_servants_meeting','absence_reason','meeting_absence_reason']
};
var BOOLS = ['active','deleted','liturgy','meeting','communion','confession','prepared_lesson','special_case','lords_brother','servants_meeting','had_servants_meeting'];
var NUMS = ['amount','ver','updated_at','created_at'];
var YOUTH_FIELDS = ['name','grade','servant_id','phone','father_phone','mother_phone','address','gps_location','birthdate','talent','notes','photo',
  'confession_father','close_friends','father_job','mother_job','siblings','deacon_rank','illnesses'];
var API_VERSION = 3;
var MAX_LEN = { photo: 45000, siblings: 3000 };

/* ---------- إعداد أول مرة ---------- */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SCHEMA).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) sh.appendRow(SCHEMA[name]);
    var head = sh.getRange(1, 1, 1, SCHEMA[name].length).getValues()[0];
    if (head.join() !== SCHEMA[name].join()) {
      throw new Error('الشيت ' + name + ' فيه أعمدة مختلفة. استخدم Google Sheet جديد فاضي.');
    }
  });
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SECRET')) props.setProperty('SECRET', Utilities.getUuid() + Utilities.getUuid());

  var users = table_('Users');
  if (!users.rows.length) {
    var temp = Utilities.getUuid().slice(0, 8);
    var admin = { id: Utilities.getUuid(), name: 'أمين الخدمة', phone: 'admin', email: Session.getEffectiveUser().getEmail(), role: 'admin', grade: '', active: true, ver: 1 };
    setPassword_(admin, temp);
    users.save(admin);
    Logger.log('اسم الدخول: admin   الباسورد المؤقت: ' + temp + '   (غيّره من التطبيق)');
  }

  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'weeklyReport') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('weeklyReport').timeBased().onWeekDay(ScriptApp.WeekDay[REPORT_DAY]).atHour(REPORT_HOUR).create();
}

/* ---------- قراءة وكتابة الشيت ---------- */
function table_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(SCHEMA[name]); }
  var values = sh.getDataRange().getValues();
  var head = values[0];
  // لو الكود فيه أعمدة جديدة في الآخر، ضيف عناوينها تلقائياً
  var cols = SCHEMA[name];
  if (head.length < cols.length && head.join() === cols.slice(0, head.length).join()) {
    sh.getRange(1, 1, 1, cols.length).setValues([cols]);
    head = cols;
  }
  var rows = [], index = {};
  for (var i = 1; i < values.length; i++) {
    var o = { _row: i + 1 };
    for (var j = 0; j < head.length; j++) o[head[j]] = read_(head[j], j < values[i].length ? values[i][j] : '');
    if (!o.id) continue;
    rows.push(o);
    index[o.id] = o;
  }
  var next = values.length + 1;
  return {
    rows: rows,
    get: function (id) { return index[String(id)]; },
    save: function (o) {
      o.updated_at = Date.now();
      var line = SCHEMA[name].map(function (k) { return write_(o[k]); });
      if (!o._row) { o._row = next++; rows.push(o); }
      else rows.forEach(function (r, i) { if (r._row === o._row) rows[i] = o; });
      index[o.id] = o;
      sh.getRange(o._row, 1, 1, line.length).setValues([line]);
    }
  };
}
function read_(key, v) {
  if (BOOLS.indexOf(key) >= 0) return v === true || String(v).toUpperCase() === 'TRUE';
  if (NUMS.indexOf(key) >= 0) return Number(v) || 0;
  if (v instanceof Date) return Utilities.formatDate(v, SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'yyyy-MM-dd');
  return String(v);
}
/* العلامة ' بتخلي الشيت يعامل القيمة كنص: الأرقام تفضل بالصفر ومفيش معادلات تتحقن */
function write_(v) {
  if (v === undefined || v === null || v === '') return '';
  return typeof v === 'string' ? "'" + v : v;
}
function clean_(v, max) { return String(v === undefined || v === null ? '' : v).slice(0, max || 500); }

/* ---------- الباسورد والدخول ---------- */
function hex_(bytes) {
  return bytes.map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
}
function hashPassword_(password, salt) {
  var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  var h = salt + password;
  for (var i = 0; i < 500; i++) h = hex_(Utilities.computeHmacSha256Signature(h + salt, secret, Utilities.Charset.UTF_8));
  return h;
}
function setPassword_(user, password) {
  if (String(password).length < 6) throw new Error('الباسورد لازم 6 حروف أو أرقام على الأقل');
  user.salt = Utilities.getUuid();
  user.hash = hashPassword_(String(password), user.salt);
}
function sign_(text) {
  var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  return hex_(Utilities.computeHmacSha256Signature(text, secret, Utilities.Charset.UTF_8));
}
function token_(u) {
  var body = u.id + '|' + u.ver + '|' + (Date.now() + TOKEN_DAYS * 864e5);
  return body + '|' + sign_(body);
}
function auth_(token, users) {
  var p = String(token || '').split('|');
  if (p.length !== 4 || sign_(p.slice(0, 3).join('|')) !== p[3] || Number(p[2]) < Date.now()) return null;
  var u = users.get(p[0]);
  return u && u.active && String(u.ver) === p[1] ? u : null;
}
function normPhone_(p) {
  return String(p || '').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/\s+/g, '').toLowerCase();
}
function publicUser_(u, full) {
  var o = { id: u.id, name: u.name, role: u.role, grade: u.grade, active: u.active };
  if (full) { o.phone = u.phone; o.email = u.email; }
  return o;
}

/* ---------- API ---------- */
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return json_({ ok: true }); }   // القراءة لازم تسجيل دخول (POST)

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var req = JSON.parse(e.postData.contents);
    lock.waitLock(25000);
    var users = table_('Users');
    if (req.action === 'login') return json_(login_(req, users));
    var me = auth_(req.token, users);
    if (!me) return json_({ ok: false, code: 'AUTH', error: 'انتهت الجلسة، سجل دخول تاني' });
    if (req.action === 'sync') return json_(sync_(req, me, users));
    return json_({ ok: false, error: 'طلب غير معروف' });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function login_(req, users) {
  var phone = normPhone_(req.phone);
  var cache = CacheService.getScriptCache();
  var key = 'fail_' + phone;
  var fails = Number(cache.get(key)) || 0;
  if (fails >= 5) return { ok: false, error: 'محاولات كتير غلط. استنى ربع ساعة.' };
  var u = users.rows.filter(function (x) { return normPhone_(x.phone) === phone && x.active; })[0];
  if (!u || hashPassword_(String(req.password || ''), u.salt) !== u.hash) {
    cache.put(key, String(fails + 1), 900);
    return { ok: false, error: 'رقم التليفون أو الباسورد غلط' };
  }
  cache.remove(key);
  return { ok: true, token: token_(u), user: publicUser_(u, true) };
}

/* ينفذ العمليات اللي على الموبايل، وبعدين يرجع اللي اتغير من آخر مزامنة */
function sync_(req, me, users) {
  var t = { Users: users };
  var get = function (n) { return t[n] || (t[n] = table_(n)); };
  var started = Date.now();
  var results = (req.ops || []).map(function (op) {
    try { apply_(op, me, get); return { opId: op.opId, ok: true }; }
    catch (err) { return { opId: op.opId, ok: false, error: String(err.message || err) }; }
  });

  var since = Number(req.since) || 0;
  var admin = me.role === 'admin';
  var changed = function (n, filter) {
    return get(n).rows.filter(function (r) { return r.updated_at >= since || !r.updated_at; })
      .filter(filter || function () { return true; })
      .map(function (r) { var o = {}; SCHEMA[n].forEach(function (k) { o[k] = r[k]; }); return o; });
  };
  var all = function (n, filter) {
    return get(n).rows.filter(filter).map(function (r) { var o = {}; SCHEMA[n].forEach(function (k) { o[k] = r[k]; }); return o; });
  };
  var mine = function (yid) { var y = get('Youth').get(yid); return !!y && canPrivate_(me, y); };
  var res = {
    ok: true, api: API_VERSION, results: results, serverTime: started,
    me: publicUser_(me, true),
    data: {
      users: users.rows.map(function (u) { return publicUser_(u, admin); }),
      youth: changed('Youth'),
      attendance: changed('Attendance'),
      points: changed('Points'),
      visits: changed('Visits'),
      special: all('Special', function (r) { return mine(r.id); }),
      specialNotes: all('SpecialNotes', function (r) { return mine(r.youth_id); }),
      reports: admin ? all('Reports', function () { return true; }) : [],
    }
  };
  // تغيير الباسورد بيلغي الجلسات القديمة، فنرجع token جديد لصاحب الطلب
  res.token = token_(me);
  return res;
}

/* ---------- الصلاحيات والعمليات ---------- */
function need_(cond, msg) { if (!cond) throw new Error(msg || 'ليس لديك صلاحية'); }
function canEdit_(me, youth) { return me.role === 'admin' || (!!me.grade && youth.grade === me.grade); }
function canPrivate_(me, youth) { return me.role === 'admin' || (!!youth.servant_id && youth.servant_id === me.id); }
function isDate_(d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); }
function youthFields_(target, f) {
  YOUTH_FIELDS.forEach(function (k) {
    if (f[k] !== undefined) target[k] = clean_(f[k], MAX_LEN[k] || 500);
  });
  need_(target.name, 'الاسم مطلوب');
  need_(GRADES.indexOf(target.grade) >= 0, 'المرحلة غير صحيحة');
}

function apply_(op, me, get) {
  var d = op.data || {};
  var id = clean_(d.id, 80);
  var admin = me.role === 'admin';
  var youth = function (yid) {
    var y = get('Youth').get(yid);
    need_(y && !y.deleted, 'المخدوم غير موجود');
    return y;
  };

  switch (op.type) {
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
    case 'report.save': {   // الأمين بس هو اللي يسجل تقارير الخدام
      need_(admin, 'تسجيل التقارير لأمين الخدمة بس');
      var uid = clean_(d.user_id, 80);
      need_(get('Users').get(uid), 'الخادم غير موجود');
      need_(isDate_(d.week_start), 'تاريخ غير صحيح');
      var rid = uid + '_' + d.week_start;
      var rep = get('Reports').get(rid) || { id: rid, user_id: uid, week_start: d.week_start };
      ['prepared_lesson', 'liturgy', 'communion', 'meeting', 'servants_meeting', 'had_servants_meeting'].forEach(function (k) { rep[k] = d[k] === true; });
      rep.notes = clean_(d.notes, 2000);
      rep.absence_reason = clean_(d.absence_reason);
      rep.meeting_absence_reason = clean_(d.meeting_absence_reason);
      get('Reports').save(rep);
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
    case 'user.save': {
      need_(admin);
      var users = get('Users');
      var u = users.get(id) || { id: id, ver: 1, active: true };
      need_(id, 'كود ناقص');
      var phone = normPhone_(d.phone);
      need_(clean_(d.name) && phone, 'الاسم والتليفون مطلوبين');
      need_(!users.rows.some(function (x) { return x.id !== id && normPhone_(x.phone) === phone; }), 'رقم التليفون مستخدم');
      var role = d.role === 'admin' ? 'admin' : 'servant';
      var active = d.active !== false;
      need_(u.id !== me.id || (role === 'admin' && active), 'مينفعش تشيل صلاحيتك بنفسك');
      u.name = clean_(d.name, 100); u.phone = phone; u.email = clean_(d.email, 100);
      u.role = role; u.grade = GRADES.indexOf(d.grade) >= 0 ? d.grade : ''; u.active = active;
      if (d.password) { setPassword_(u, d.password); if (u.id !== me.id) u.ver++; }
      need_(u.hash, 'اكتب باسورد للخادم الجديد');
      users.save(u);
      return;
    }
    case 'password.change': {
      need_(hashPassword_(String(d.old || ''), me.salt) === me.hash, 'الباسورد القديم غلط');
      setPassword_(me, d.password);
      me.ver++;
      get('Users').save(me);
      return;
    }
    default:
      need_(false, 'عملية غير معروفة');
  }
}

/* ---------- تقرير الإيميل الأسبوعي ---------- */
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
