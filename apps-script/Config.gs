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
  Activities: ['id','name','type','date','price','eval_from','liturgy_pct','meeting_pct','installments','deleted','created_by','updated_at'],
  Participants: ['id','activity_id','youth_id','exception_reason','meeting_waived','added_by','deleted','updated_at'],
  Payments: ['id','activity_id','youth_id','amount','date','by','deleted','updated_at'],
  Users: ['id','name','phone','email','role','grade','active','salt','hash','ver','updated_at'],
  Youth: ['id','name','grade','servant_id','phone','father_phone','mother_phone','address','gps_location','birthdate','talent','notes','photo','created_by','created_at','deleted','updated_at',
    'confession_father','close_friends','father_job','mother_job','siblings','deacon_rank','illnesses'],
  Attendance: ['id','youth_id','date','liturgy','meeting','communion','confession','behavior','by','updated_at'],
  Points: ['id','youth_id','amount','reason','date','by','deleted','updated_at'],
  Visits: ['id','youth_id','type','date','notes','by','deleted','updated_at'],
  Reports: ['id','user_id','week_start','prepared_lesson','liturgy','communion','meeting','notes','updated_at',
    'servants_meeting','had_servants_meeting','absence_reason','meeting_absence_reason']
};
var BOOLS = ['active','deleted','liturgy','meeting','communion','confession','prepared_lesson','special_case','lords_brother','servants_meeting','had_servants_meeting','installments','meeting_waived'];
var NUMS = ['amount','price','liturgy_pct','meeting_pct','ver','updated_at','created_at'];
var YOUTH_FIELDS = ['name','grade','servant_id','phone','father_phone','mother_phone','address','gps_location','birthdate','talent','notes','photo',
  'confession_father','close_friends','father_job','mother_job','siblings','deacon_rank','illnesses'];
var API_VERSION = 3;
var MAX_LEN = { photo: 45000, siblings: 3000 };
