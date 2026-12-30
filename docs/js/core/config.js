export const GRADES = ["أولى ثانوي", "تانية ثانوي", "تالتة ثانوي"];
export const NEEDED_API = 3;
// أقل نسخة سكريبت تقدر تستقبل بيانات التطبيق ده
export const TABLES = [
  "youth",
  "attendance",
  "points",
  "visits",
  "reports",
  "special",
  "specialNotes",
  "activities",
  "participants",
  "payments",
];
export const FULL = ["special", "specialNotes", "reports"];
// السيرفر بيبعتهم كاملين كل مرة
export const emptyState = () => ({
  token: "",
  me: null,
  needLogin: false,
  since: 0,
  lastSync: 0,
  users: [],
  base: Object.fromEntries(TABLES.map((t) => [t, {}])),
  outbox: [],
  failed: [],
});
