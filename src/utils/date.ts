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
 * Safely parses a Date or ISO string into a local Date without UTC day shifts
 */
export const parseLocalDate = (dateInput: string | Date = new Date()): Date => {
  if (dateInput instanceof Date) return new Date(dateInput.getTime());
  if (typeof dateInput === 'string') {
    const match = dateInput.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      const year = parseInt(match[1], 10);
      const month = parseInt(match[2], 10) - 1;
      const day = parseInt(match[3], 10);
      return new Date(year, month, day);
    }
  }
  return new Date(dateInput);
};

/**
 * Calculates the week number for a given date (1-53).
 * In our church calendar, the service week begins on Sunday (Sunday to Saturday).
 * Aligning Sunday with Monday-Saturday of the same week ensures Sunday through Saturday share the exact same week number.
 */
export const getISOWeekNumber = (dateInput: string | Date = new Date()): number => {
  const d = parseLocalDate(dateInput);
  d.setHours(0, 0, 0, 0);

  // If Sunday (0), shift by +1 day (to Monday) so it belongs to the same church week
  if (d.getDay() === 0) {
    d.setDate(d.getDate() + 1);
  }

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
  const d = parseLocalDate(dateInput);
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

/**
 * Checks whether a birthdate falls in the current calendar month
 */
export const isBirthdayThisMonth = (birthdate: string | Date): boolean => {
  const d = parseLocalDate(birthdate);
  if (isNaN(d.getTime())) return false;
  const currentMonth = new Date().getMonth();
  return d.getMonth() === currentMonth;
};

/**
 * Calculates days remaining until next birthday (0 means today)
 */
export const getDaysUntilBirthday = (birthdate: string | Date): number => {
  const bdate = parseLocalDate(birthdate);
  if (isNaN(bdate.getTime())) return 999;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let nextBday = new Date(today.getFullYear(), bdate.getMonth(), bdate.getDate());
  nextBday.setHours(0, 0, 0, 0);

  if (nextBday.getTime() < today.getTime()) {
    nextBday = new Date(today.getFullYear() + 1, bdate.getMonth(), bdate.getDate());
    nextBday.setHours(0, 0, 0, 0);
  }

  const diffMs = nextBday.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
};

/**
 * Calculates current age in years
 */
export const getAge = (birthdate: string | Date): number => {
  const bdate = parseLocalDate(birthdate);
  if (isNaN(bdate.getTime())) return 0;

  const today = new Date();
  let age = today.getFullYear() - bdate.getFullYear();
  const mDiff = today.getMonth() - bdate.getMonth();

  if (mDiff < 0 || (mDiff === 0 && today.getDate() < bdate.getDate())) {
    age--;
  }

  return Math.max(0, age);
};

/**
 * Friendly birthday date string (e.g., "اليوم 🎉", "غداً", "15 سبتمبر")
 */
export const formatBirthdayDisplay = (birthdate: string | Date): string => {
  const days = getDaysUntilBirthday(birthdate);
  if (days === 0) return "اليوم 🎉";
  if (days === 1) return "غداً";
  if (days === 2) return "بعد يومين";
  if (days <= 10) return `بعد ${days} أيام`;

  const d = parseLocalDate(birthdate);
  const day = d.getDate();
  const month = ARABIC_MONTHS[d.getMonth()];
  return `${day} ${month}`;
};
