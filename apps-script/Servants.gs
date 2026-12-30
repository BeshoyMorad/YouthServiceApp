/* الخدام: التقارير والحسابات */
function servantOps_(c) {
  var d = c.d, id = c.id, me = c.me, get = c.get, admin = c.admin;

  switch (c.type) {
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
