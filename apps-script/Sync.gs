/* المزامنة والصلاحيات */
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
      activities: changed('Activities'),
      participants: changed('Participants'),
      payments: changed('Payments'),
      specialNotes: all('SpecialNotes', function (r) { return mine(r.youth_id); }),
      reports: admin ? all('Reports', function () { return true; }) : [],
    }
  };
  // تغيير الباسورد بيلغي الجلسات القديمة، فنرجع token جديد لصاحب الطلب
  res.token = token_(me);
  return res;
}

function need_(cond, msg) { if (!cond) throw new Error(msg || 'ليس لديك صلاحية'); }
function canEdit_(me, youth) { return me.role === 'admin' || (!!me.grade && youth.grade === me.grade); }
function canPrivate_(me, youth) { return me.role === 'admin' || (!!youth.servant_id && youth.servant_id === me.id); }
function isDate_(d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); }

/* كل عملية بتروح للملف المسئول عنها حسب أول جزء من اسمها */
function apply_(op, me, get) {
  var d = op.data || {};
  var c = { type: op.type, d: d, id: clean_(d.id, 80), me: me, get: get, admin: me.role === 'admin' };
  c.youth = function (yid) {
    var y = get('Youth').get(yid);
    need_(y && !y.deleted, 'المخدوم غير موجود');
    return y;
  };

  switch (op.type.split('.')[0]) {
    case 'youth': case 'attendance': case 'points': case 'visit': case 'special':
      return youthOps_(c);
    case 'report': case 'user': case 'password':
      return servantOps_(c);
    case 'activity': case 'participant': case 'payment':
      return activityOps_(c);
    default:
      need_(false, 'عملية غير معروفة');
  }
}
