/* الباسورد والدخول */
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
