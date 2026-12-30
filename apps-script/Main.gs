/* الإعداد أول مرة واستقبال الطلبات */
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
