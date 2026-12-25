-- e-PreMA DSKP (KPM KSSR & KSSM) PostgreSQL Schema for Supabase
-- Note: The application also runs CREATE TABLE IF NOT EXISTS and initial KPM DSKP seeding automatically on first boot.

CREATE TABLE IF NOT EXISTS schools (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  portal_type TEXT NOT NULL CHECK(portal_type IN ('SK', 'SMK')),
  address TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  ppd TEXT NOT NULL DEFAULT '',
  session_type TEXT NOT NULL DEFAULT 'PAGI',
  academic_year INTEGER NOT NULL DEFAULT 2026
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  ic_no TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('GURU', 'PENTADBIR', 'PENYELARAS')),
  jawatan TEXT NOT NULL DEFAULT 'Guru Akademik Biasa',
  panitia TEXT NOT NULL DEFAULT '',
  reviewer_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS academic_weeks (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  week_number INTEGER NOT NULL,
  label TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  is_holiday INTEGER NOT NULL DEFAULT 0,
  holiday_name TEXT,
  submission_deadline TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS time_slots (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  slot_order INTEGER NOT NULL,
  label TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  session TEXT NOT NULL DEFAULT 'PAGI',
  is_break INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS classes (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  level_label TEXT NOT NULL,
  level_num INTEGER NOT NULL,
  student_count INTEGER NOT NULL DEFAULT 30,
  class_teacher_id TEXT REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY,
  portal_type TEXT NOT NULL CHECK(portal_type IN ('SK', 'SMK')),
  code TEXT NOT NULL,
  name_bm TEXT NOT NULL,
  name_en TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#2563eb'
);

CREATE TABLE IF NOT EXISTS dskp_standards (
  id TEXT PRIMARY KEY,
  portal_type TEXT NOT NULL CHECK(portal_type IN ('SK', 'SMK')),
  subject_code TEXT NOT NULL,
  level_num INTEGER NOT NULL,
  level_label TEXT NOT NULL,
  bidang_tema TEXT NOT NULL,
  tajuk TEXT NOT NULL,
  sk_code TEXT NOT NULL,
  sk_text TEXT NOT NULL,
  sp_code TEXT NOT NULL,
  sp_text TEXT NOT NULL,
  tp_descriptors TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS rpt_documents (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  subject_code TEXT NOT NULL,
  level_label TEXT NOT NULL,
  title TEXT NOT NULL,
  week_range TEXT NOT NULL,
  bidang_tema TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  file_ref TEXT NOT NULL DEFAULT '',
  uploaded_by_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS timetable_entries (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK(day_of_week BETWEEN 1 AND 5),
  time_slot_id TEXT NOT NULL REFERENCES time_slots(id) ON DELETE CASCADE,
  end_slot_id TEXT NOT NULL REFERENCES time_slots(id) ON DELETE CASCADE,
  class_id TEXT NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  subject_code TEXT NOT NULL,
  room TEXT NOT NULL DEFAULT 'Bilik Darjah'
);

CREATE TABLE IF NOT EXISTS rph_records (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  week_number INTEGER NOT NULL,
  lesson_date TEXT NOT NULL,
  day_of_week INTEGER NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  class_id TEXT NOT NULL,
  class_name TEXT NOT NULL,
  level_num INTEGER NOT NULL DEFAULT 4,
  subject_code TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  timetable_entry_id TEXT,
  bidang_tema TEXT NOT NULL DEFAULT '',
  tajuk TEXT NOT NULL DEFAULT '',
  sk_codes TEXT NOT NULL DEFAULT '[]',
  sp_codes TEXT NOT NULL DEFAULT '[]',
  sk_text TEXT NOT NULL DEFAULT '',
  sp_text TEXT NOT NULL DEFAULT '',
  objektif_pembelajaran TEXT NOT NULL DEFAULT '',
  kriteria_kejayaan TEXT NOT NULL DEFAULT '',
  aktiviti_induksi TEXT NOT NULL DEFAULT '',
  aktiviti_utama TEXT NOT NULL DEFAULT '',
  aktiviti_penutup TEXT NOT NULL DEFAULT '',
  bbm TEXT NOT NULL DEFAULT '[]',
  emk TEXT NOT NULL DEFAULT '[]',
  kbat_ithink TEXT NOT NULL DEFAULT '[]',
  pak21 TEXT NOT NULL DEFAULT '[]',
  pbd_kaedah TEXT NOT NULL DEFAULT '[]',
  pbd_tp_target INTEGER NOT NULL DEFAULT 4,
  is_cuti INTEGER NOT NULL DEFAULT 0,
  cuti_reason TEXT NOT NULL DEFAULT '',
  refleksi_completed INTEGER NOT NULL DEFAULT 0,
  hadir_count INTEGER NOT NULL DEFAULT 0,
  total_murid INTEGER NOT NULL DEFAULT 30,
  capai_objektif_count INTEGER NOT NULL DEFAULT 0,
  belum_capai_count INTEGER NOT NULL DEFAULT 0,
  tindakan_susulan TEXT NOT NULL DEFAULT '',
  refleksi_catatan TEXT NOT NULL DEFAULT '',
  pdpc_ditangguh INTEGER NOT NULL DEFAULT 0,
  ditangguh_sebab TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'DRAF' CHECK(status IN ('DRAF', 'DIHANTAR', 'DISAHKAN', 'PERLU_PINDAAN')),
  submitted_at TEXT,
  reviewer_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TEXT,
  reviewer_comment TEXT NOT NULL DEFAULT '',
  is_locked INTEGER NOT NULL DEFAULT 0,
  cloned_from_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shared_resources (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK(category IN ('BBM', 'RPT', 'DSKP', 'PEKELILING', 'MODUL')),
  subject_code TEXT NOT NULL DEFAULT 'UMUM',
  level_label TEXT NOT NULL DEFAULT 'Semua',
  description TEXT NOT NULL DEFAULT '',
  url_or_ref TEXT NOT NULL DEFAULT '',
  uploaded_by TEXT NOT NULL,
  uploaded_by_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  actor_id TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rph_school_week ON rph_records (school_id, week_number);
CREATE INDEX IF NOT EXISTS idx_rph_teacher ON rph_records (teacher_id, week_number);
CREATE INDEX IF NOT EXISTS idx_dskp_portal_subj ON dskp_standards (portal_type, subject_code, level_num);
CREATE INDEX IF NOT EXISTS idx_tt_teacher ON timetable_entries (school_id, teacher_id);
