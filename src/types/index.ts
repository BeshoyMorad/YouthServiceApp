export type UserRole = "superAdmin" | "admin" | "servant";

export interface UserRecord {
  id: string | number;
  name: string;
  phone: string;
  password: string;
  role: UserRole;
}

export interface YouthRecord {
  id: string | number;
  name: string;
  address: string;
  gps_location: string;
  birthdate: string;
  phone: string;
  grade: "أولى ثانوي" | "تانية ثانوي" | "تالتة ثانوي";
  father_phone?: string;
  mother_phone?: string;
  talent?: string;
  notes?: string;
  photo_url?: string;
  servant_id: string | number;

  // Optional convenience aliases for UI
  servant_name?: string;
  servant_phone?: string;
}

export interface YouthLog {
  id: string; // format: {youth_id}_{YYYY-MM-DD}
  youth_id: string | number;
  date: string; // YYYY-MM-DD
  liturgy: boolean;
  meeting: boolean;
  behavior: string;
  communion: boolean;
  confession: boolean;

  // Optional convenience fields
  youth_name?: string;
  notes?: string;
  servant_phone?: string;
}

export interface ServantReport {
  id: string; // format: {servant_id}_Week{ISO_Week_Number}
  servant_id: string | number;
  week_start_date: string; // YYYY-MM-DD
  prepared_lesson: boolean;
  attended_liturgy: boolean;
  communion: boolean;
  attended_meeting: boolean;
  servant_notes: string;
}

export type VisitType = "home" | "phone";

export interface VisitRecord {
  id: string; // format: {youth_id}_{visit_type}_{YYYY-MM-DD}
  youth_id: string | number;
  servant_id: string | number;
  type: VisitType;
  date: string; // YYYY-MM-DD
  notes: string;
}

export interface ThirtyDayActivitySummary {
  liturgyCount: number;
  meetingCount: number;
  communionCount: number;
  confessionCount: number;
  totalLogs: number;
  liturgyRate: number;
  meetingRate: number;
  communionRate: number;
  recentBehaviors: string[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface AuthContextType {
  user: UserRecord | null;
  isLoading: boolean;
  login: (
    phone: string,
    password: string,
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

export interface RedFlagYouth {
  youth: YouthRecord;
  missedMeetingsCount: number;
  missedCommunionCount: number;
  lastAttendedMeetingDate: string | null;
  lastCommunionDate: string | null;
  flagReason: string;
}

export interface ServiceStats {
  totalYouth: number;
  totalServants: number;
  averageMeetingAttendance: number;
  averageLiturgyAttendance: number;
  redFlagsCount: number;
}
