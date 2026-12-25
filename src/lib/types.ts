export type PortalType = "SK" | "SMK";
export type UserRole = "GURU" | "PENTADBIR" | "PENYELARAS";
export type RphStatus = "DRAF" | "DIHANTAR" | "DISAHKAN" | "PERLU_PINDAAN";
export type Lang = "bm" | "en";

export interface School {
  id: string;
  code: string;
  name: string;
  portal_type: PortalType;
  address: string;
  state: string;
  ppd: string;
  session_type: "PAGI" | "PETANG" | "DUA_SESI";
  academic_year: number;
}

export interface User {
  id: string;
  school_id: string;
  name: string;
  email: string;
  ic_no: string;
  role: UserRole;
  jawatan: string;
  panitia: string;
  reviewer_id: string | null;
  reviewer_name?: string | null;
  is_active: number;
}

export interface AuthSession {
  user: User;
  school: School;
}

export interface AcademicWeek {
  id: string;
  school_id: string;
  week_number: number;
  label: string;
  start_date: string;
  end_date: string;
  is_holiday: number;
  holiday_name: string | null;
  submission_deadline: string;
}

export interface TimeSlot {
  id: string;
  school_id: string;
  slot_order: number;
  label: string;
  start_time: string;
  end_time: string;
  session: "PAGI" | "PETANG";
  is_break: number;
}

export interface SchoolClass {
  id: string;
  school_id: string;
  name: string;
  level_label: string;
  level_num: number;
  student_count: number;
  class_teacher_id: string | null;
}

export interface Subject {
  id: string;
  portal_type: PortalType;
  code: string;
  name_bm: string;
  name_en: string;
  color: string;
}

export interface DskpStandard {
  id: string;
  portal_type: PortalType;
  subject_code: string;
  level_num: number;
  level_label: string;
  bidang_tema: string;
  tajuk: string;
  sk_code: string;
  sk_text: string;
  sp_code: string;
  sp_text: string;
  tp_descriptors: string[];
}

export interface RptDocument {
  id: string;
  school_id: string;
  subject_code: string;
  level_label: string;
  title: string;
  week_range: string;
  bidang_tema: string;
  notes: string;
  file_ref: string;
  uploaded_by_name: string;
  created_at: string;
}

export interface TimetableEntry {
  id: string;
  school_id: string;
  teacher_id: string;
  day_of_week: number; // 1=Isnin .. 5=Jumaat
  time_slot_id: string;
  end_slot_id: string;
  start_time?: string;
  end_time?: string;
  slot_label?: string;
  class_id: string;
  class_name?: string;
  level_label?: string;
  level_num?: number;
  student_count?: number;
  subject_code: string;
  subject_name?: string;
  subject_color?: string;
  room: string;
}

export interface RphRecord {
  id: string;
  school_id: string;
  teacher_id: string;
  teacher_name?: string;
  teacher_jawatan?: string;
  week_number: number;
  lesson_date: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  class_id: string;
  class_name: string;
  level_num: number;
  subject_code: string;
  subject_name: string;
  timetable_entry_id: string | null;
  bidang_tema: string;
  tajuk: string;
  sk_codes: string[];
  sp_codes: string[];
  sk_text: string;
  sp_text: string;
  objektif_pembelajaran: string;
  kriteria_kejayaan: string;
  aktiviti_induksi: string;
  aktiviti_utama: string;
  aktiviti_penutup: string;
  bbm: string[];
  emk: string[];
  kbat_ithink: string[];
  pak21: string[];
  pbd_kaedah: string[];
  pbd_tp_target: number;
  is_cuti: number;
  cuti_reason: string;
  refleksi_completed: number;
  hadir_count: number;
  total_murid: number;
  capai_objektif_count: number;
  belum_capai_count: number;
  tindakan_susulan: string;
  refleksi_catatan: string;
  pdpc_ditangguh: number;
  ditangguh_sebab: string;
  status: RphStatus;
  submitted_at: string | null;
  reviewer_id: string | null;
  reviewer_name?: string | null;
  reviewed_at: string | null;
  reviewer_comment: string;
  is_locked: number;
  cloned_from_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface SharedResource {
  id: string;
  school_id: string;
  title: string;
  category: "BBM" | "RPT" | "DSKP" | "PEKELILING" | "MODUL";
  subject_code: string;
  level_label: string;
  description: string;
  url_or_ref: string;
  uploaded_by: string;
  uploaded_by_name: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  school_id: string;
  actor_id: string;
  actor_name: string;
  action: string;
  target_type: string;
  target_id: string;
  details: string;
  created_at: string;
}
