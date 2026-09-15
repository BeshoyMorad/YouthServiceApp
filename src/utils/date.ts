/**
 * Date helper utilities for Arabic locale, ISO weeks, and date calculations
 */

const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

const ARABIC_DAYS = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

/**
 * Formats a Date or ISO string into a friendly Arabic string, e.g., "الأحد، 15 سبتمبر 2024"
 */
export const formatArabicDate = (dateInput: string | Date | undefined | null): string => {
  if (!dateInput) return '-';
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return String(dateInput);

  const dayName = ARABIC_DAYS[date.getDay()];
  const day = date.getDate();
  const month = ARABIC_MONTHS[date.getMonth()];
  const year = date.getFullYear();

  return `${dayName}، ${day} ${month} ${year}`;
};

/**
 * Returns date formatted as YYYY-MM-DD
 */
export const toISODateString = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Calculates how many whole weeks have elapsed between a given date and now
 */
export const getWeeksPassed = (dateInput: string | Date): number => {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return 999;

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  if (diffMs <= 0) return 0;

  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return Math.floor(diffDays / 7);
};

/**
 * Calculates the ISO 8601 week number for a given date (1-53)
 */
export const getISOWeekNumber = (dateInput: string | Date = new Date()): number => {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : new Date(dateInput.getTime());
  d.setHours(0, 0, 0, 0);
  // Thursday in current week decides the year.
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  // January 4 is always in week 1.
  const week1 = new Date(d.getFullYear(), 0, 4);
  // Adjust to Thursday in week 1 and count number of weeks from date to week1.
  return (
    1 +
    Math.round(
      ((d.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7
    )
  );
};

/**
 * Returns the Sunday starting date of the week for a given date
 */
export const getWeekStartDate = (dateInput: string | Date = new Date()): string => {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : new Date(dateInput.getTime());
  const day = d.getDay(); // 0 is Sunday
  const diff = d.getDate() - day;
  const sunday = new Date(d.setDate(diff));
  return toISODateString(sunday);
};

/**
 * Checks whether a date string is within the last 30 days
 */
export const isWithinLast30Days = (dateInput: string | Date): boolean => {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return false;
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  return diffMs >= 0 && diffMs <= thirtyDaysMs;
};
