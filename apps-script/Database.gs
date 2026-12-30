/* قراءة وكتابة الشيت */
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
