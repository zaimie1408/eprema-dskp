import { Pool, QueryResultRow } from "pg";
import { attachDatabasePool } from "@vercel/functions";
import crypto from "node:crypto";
import { SEED_DSKP, SEED_SUBJECTS } from "./seed-dskp";

declare global {
  var __epremaPgPool: Pool | undefined;
  var __epremaPgReadyPromise: Promise<void> | undefined;
}

export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(`eprema-kpm-salt:${password}`).digest("hex");
}

export function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

function resolveConnectionString(): string | undefined {
  return (
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.DATABASE_URL ||
    process.env.SUPABASE_DB_URL
  );
}

export function getPool(): Pool {
  if (global.__epremaPgPool) {
    return global.__epremaPgPool;
  }

  const connectionString = resolveConnectionString();
  if (!connectionString) {
    throw new Error(
      "Supabase PostgreSQL connection string is not set. Configure POSTGRES_URL or DATABASE_URL in Vercel Environment Variables or .env.local."
    );
  }

  const isLocal =
    connectionString.includes("localhost") || connectionString.includes("127.0.0.1");

  let cleanConnectionString = connectionString;
  if (!isLocal) {
    try {
      const parsed = new URL(connectionString);
      parsed.searchParams.delete("sslmode");
      cleanConnectionString = parsed.toString();
    } catch {
      cleanConnectionString = connectionString.replace(/([?&])sslmode=[^&]*(&?)/gi, "$1").replace(/[?&]$/, "");
    }
  }

  const pool = new Pool({
    connectionString: cleanConnectionString,
    max: 5,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
  });

  attachDatabasePool(pool);
  global.__epremaPgPool = pool;
  return pool;
}

export async function ensureDbReady(): Promise<Pool> {
  const pool = getPool();
  if (!global.__epremaPgReadyPromise) {
    global.__epremaPgReadyPromise = initAndSeed(pool).catch((err) => {
      global.__epremaPgReadyPromise = undefined;
      throw err;
    });
  }
  await global.__epremaPgReadyPromise;
  return pool;
}

export async function dbQuery<T extends QueryResultRow = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  const pool = await ensureDbReady();
  const res = await pool.query<T>(sql, params);
  return res.rows;
}

export async function dbQueryOne<T extends QueryResultRow = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T | undefined> {
  const rows = await dbQuery<T>(sql, params);
  return rows[0];
}

export async function dbExecute(sql: string, params: unknown[] = []): Promise<number> {
  const pool = await ensureDbReady();
  const res = await pool.query(sql, params);
  return res.rowCount ?? 0;
}

async function initAndSeed(pool: Pool) {
  await pool.query(`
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
  `);

  const countRes = await pool.query<{ c: string }>("SELECT COUNT(*) as c FROM schools");
  if (Number(countRes.rows[0]?.c || 0) > 0) return;

  const defaultPass = hashPassword("kpm2026");

  // 1. Schools (SK & SMK portals)
  await pool.query(
    `INSERT INTO schools (id, code, name, portal_type, address, state, ppd, session_type, academic_year)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9), ($10,$11,$12,$13,$14,$15,$16,$17,$18)
     ON CONFLICT (id) DO NOTHING`,
    [
      "sch_sk_01", "BBA0012", "SK Seri Harmoni", "SK", "Jalan Harmoni 3, Seksyen 7, 40000 Shah Alam", "Selangor", "PPD Petaling Perdana", "PAGI", 2026,
      "sch_smk_01", "BEA4601", "SMK Taman Melawati", "SMK", "Jalan J1, Taman Melawati, 53100 Kuala Lumpur", "Selangor", "PPD Gombak", "PAGI", 2026,
    ]
  );

  // 2. Subjects
  for (let idx = 0; idx < SEED_SUBJECTS.length; idx++) {
    const s = SEED_SUBJECTS[idx];
    await pool.query(
      `INSERT INTO subjects (id, portal_type, code, name_bm, name_en, color)
       VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING`,
      [`sub_${s.portal_type}_${idx + 1}`, s.portal_type, s.code, s.name_bm, s.name_en, s.color]
    );
  }

  // 3. DSKP Standards
  for (let idx = 0; idx < SEED_DSKP.length; idx++) {
    const d = SEED_DSKP[idx];
    await pool.query(
      `INSERT INTO dskp_standards (id, portal_type, subject_code, level_num, level_label, bidang_tema, tajuk, sk_code, sk_text, sp_code, sp_text, tp_descriptors)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (id) DO NOTHING`,
      [
        `dskp_${idx + 1}`, d.portal_type, d.subject_code, d.level_num, d.level_label,
        d.bidang_tema, d.tajuk, d.sk_code, d.sk_text, d.sp_code, d.sp_text,
        JSON.stringify(d.tp_descriptors),
      ]
    );
  }

  // 4. Users (SK & SMK)
  const seedUsers = [
    ["usr_sk_gb", "sch_sk_01", "Pn. Hajah Rahmah binti Ismail", "gb@sk.eprema.my", "720415-10-5122", defaultPass, "PENTADBIR", "Guru Besar", "Pentadbiran", null],
    ["usr_sk_pk", "sch_sk_01", "En. Mohd Fairuz bin Razak", "pk1@sk.eprema.my", "780921-08-5311", defaultPass, "PENTADBIR", "PK Pentadbiran", "Kurikulum", "usr_sk_gb"],
    ["usr_sk_admin", "sch_sk_01", "En. Syafiq bin Roslan", "admin@sk.eprema.my", "890312-14-5677", defaultPass, "PENYELARAS", "Penyelaras e-PreMA & ICT", "TMK", "usr_sk_pk"],
    ["usr_sk_guru1", "sch_sk_01", "Cikgu Nurul Aina binti Hassan", "aina@sk.eprema.my", "910704-10-5488", defaultPass, "GURU", "Guru Akademik Biasa", "Sains & Matematik", "usr_sk_pk"],
    ["usr_sk_guru2", "sch_sk_01", "Cikgu Ahmad Zaki bin Othman", "zaki@sk.eprema.my", "880519-06-5233", defaultPass, "GURU", "Ketua Panitia Bahasa Melayu", "Bahasa Melayu", "usr_sk_pk"],
    ["usr_smk_pengetua", "sch_smk_01", "Tn. Hj. Kamaruddin bin Salleh", "pengetua@smk.eprema.my", "690811-01-5211", defaultPass, "PENTADBIR", "Pengetua", "Pentadbiran", null],
    ["usr_smk_admin", "sch_smk_01", "Pn. Farah Nadia binti Karim", "admin@smk.eprema.my", "860220-10-5890", defaultPass, "PENYELARAS", "Penyelaras e-PreMA / GKMP", "Sains & Matematik", "usr_smk_pengetua"],
    ["usr_smk_guru1", "sch_smk_01", "Cikgu Muhammad Hafiz bin Aziz", "hafiz@smk.eprema.my", "921108-14-5123", defaultPass, "GURU", "Guru Matematik & ASK", "Matematik", "usr_smk_pengetua"],
  ];

  for (const u of seedUsers) {
    await pool.query(
      `INSERT INTO users (id, school_id, name, email, ic_no, password_hash, role, jawatan, panitia, reviewer_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (id) DO NOTHING`,
      u
    );
  }

  // 5. Time Slots
  const periods = [
    ["Masa 1", "07:30", "08:00", 0],
    ["Masa 2", "08:00", "08:30", 0],
    ["Masa 3", "08:30", "09:00", 0],
    ["Masa 4", "09:00", "09:30", 0],
    ["Masa 5", "09:30", "10:00", 0],
    ["Rehat", "10:00", "10:30", 1],
    ["Masa 6", "10:30", "11:00", 0],
    ["Masa 7", "11:00", "11:30", 0],
    ["Masa 8", "11:30", "12:00", 0],
    ["Masa 9", "12:00", "12:30", 0],
    ["Masa 10", "12:30", "13:00", 0],
  ] as const;

  for (const schId of ["sch_sk_01", "sch_smk_01"]) {
    for (let idx = 0; idx < periods.length; idx++) {
      const [label, start, end, isBreak] = periods[idx];
      await pool.query(
        `INSERT INTO time_slots (id, school_id, slot_order, label, start_time, end_time, session, is_break)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (id) DO NOTHING`,
        [`slot_${schId}_${idx + 1}`, schId, idx + 1, label, start, end, "PAGI", isBreak]
      );
    }
  }

  // 6. Academic Weeks
  const weekDefs = [
    [1, "Minggu 1", "2026-01-12", "2026-01-16", 0, null, "2026-01-16"],
    [2, "Minggu 2", "2026-01-19", "2026-01-23", 0, null, "2026-01-23"],
    [3, "Minggu 3", "2026-01-26", "2026-01-30", 0, null, "2026-01-30"],
    [4, "Minggu 4", "2026-02-02", "2026-02-06", 0, null, "2026-02-06"],
    [5, "Minggu 5", "2026-02-09", "2026-02-13", 0, null, "2026-02-13"],
    [6, "Minggu 6 (Cuti Perayaan)", "2026-02-16", "2026-02-20", 1, "Cuti Tahun Baharu Cina", "2026-02-20"],
  ] as const;

  for (const schId of ["sch_sk_01", "sch_smk_01"]) {
    for (const [num, label, s, e, hol, hname, dl] of weekDefs) {
      await pool.query(
        `INSERT INTO academic_weeks (id, school_id, week_number, label, start_date, end_date, is_holiday, holiday_name, submission_deadline)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING`,
        [`wk_${schId}_${num}`, schId, num, label, s, e, hol, hname, dl]
      );
    }
  }

  // 7. Classes
  const seedClasses = [
    ["cls_sk_4b", "sch_sk_01", "4 Bestari", "Tahun 4", 4, 32, "usr_sk_guru1"],
    ["cls_sk_4c", "sch_sk_01", "4 Cemerlang", "Tahun 4", 4, 30, "usr_sk_guru2"],
    ["cls_sk_5a", "sch_sk_01", "5 Amanah", "Tahun 5", 5, 34, null],
    ["cls_sk_5b", "sch_sk_01", "5 Bestari", "Tahun 5", 5, 31, null],
    ["cls_smk_3a", "sch_smk_01", "3 Amanah", "Tingkatan 3", 3, 33, "usr_smk_guru1"],
    ["cls_smk_3b", "sch_smk_01", "3 Bestari", "Tingkatan 3", 3, 30, null],
    ["cls_smk_4s1", "sch_smk_01", "4 Sains 1", "Tingkatan 4", 4, 28, null],
  ];
  for (const c of seedClasses) {
    await pool.query(
      `INSERT INTO classes (id, school_id, name, level_label, level_num, student_count, class_teacher_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING`,
      c
    );
  }

  // 8. Timetable
  const seedTt = [
    ["tt_sk_1", "sch_sk_01", "usr_sk_guru1", 1, "slot_sch_sk_01_1", "slot_sch_sk_01_2", "cls_sk_4b", "SN", "Makmal Sains 1"],
    ["tt_sk_2", "sch_sk_01", "usr_sk_guru1", 1, "slot_sch_sk_01_4", "slot_sch_sk_01_5", "cls_sk_4c", "MT", "Bilik 4C"],
    ["tt_sk_3", "sch_sk_01", "usr_sk_guru1", 2, "slot_sch_sk_01_2", "slot_sch_sk_01_3", "cls_sk_5a", "SN", "Makmal Sains 1"],
    ["tt_sk_4", "sch_sk_01", "usr_sk_guru1", 3, "slot_sch_sk_01_1", "slot_sch_sk_01_2", "cls_sk_4b", "MT", "Bilik 4B"],
    ["tt_sk_5", "sch_sk_01", "usr_sk_guru1", 4, "slot_sch_sk_01_7", "slot_sch_sk_01_8", "cls_sk_5b", "MT", "Bilik 5B"],
    ["tt_sk_6", "sch_sk_01", "usr_sk_guru1", 5, "slot_sch_sk_01_2", "slot_sch_sk_01_3", "cls_sk_4b", "SN", "Makmal Sains 1"],
    ["tt_sk_7", "sch_sk_01", "usr_sk_guru2", 1, "slot_sch_sk_01_1", "slot_sch_sk_01_2", "cls_sk_4c", "BM", "Bilik 4C"],
    ["tt_sk_8", "sch_sk_01", "usr_sk_guru2", 2, "slot_sch_sk_01_4", "slot_sch_sk_01_5", "cls_sk_4b", "BM", "Bilik 4B"],
    ["tt_smk_1", "sch_smk_01", "usr_smk_guru1", 1, "slot_sch_smk_01_1", "slot_sch_smk_01_2", "cls_smk_3a", "MT", "Bilik 3A"],
    ["tt_smk_2", "sch_smk_01", "usr_smk_guru1", 2, "slot_sch_smk_01_3", "slot_sch_smk_01_4", "cls_smk_3a", "ASK", "Makmal Komputer 1"],
    ["tt_smk_3", "sch_smk_01", "usr_smk_guru1", 3, "slot_sch_smk_01_7", "slot_sch_smk_01_8", "cls_smk_4s1", "MT", "Bilik 4S1"],
  ];
  for (const t of seedTt) {
    await pool.query(
      `INSERT INTO timetable_entries (id, school_id, teacher_id, day_of_week, time_slot_id, end_slot_id, class_id, subject_code, room)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING`,
      t
    );
  }

  // 9. Sample RPH Records
  const rphInsertSql = `
    INSERT INTO rph_records (
      id, school_id, teacher_id, week_number, lesson_date, day_of_week, start_time, end_time,
      class_id, class_name, level_num, subject_code, subject_name, timetable_entry_id,
      bidang_tema, tajuk, sk_codes, sp_codes, sk_text, sp_text,
      objektif_pembelajaran, kriteria_kejayaan, aktiviti_induksi, aktiviti_utama, aktiviti_penutup,
      bbm, emk, kbat_ithink, pak21, pbd_kaedah, pbd_tp_target,
      is_cuti, cuti_reason, refleksi_completed, hadir_count, total_murid, capai_objektif_count, belum_capai_count,
      tindakan_susulan, refleksi_catatan, pdpc_ditangguh, ditangguh_sebab,
      status, submitted_at, reviewer_id, reviewed_at, reviewer_comment, is_locked
    ) VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,
      $9,$10,$11,$12,$13,$14,
      $15,$16,$17,$18,$19,$20,
      $21,$22,$23,$24,$25,
      $26,$27,$28,$29,$30,$31,
      $32,$33,$34,$35,$36,$37,$38,
      $39,$40,$41,$42,
      $43,$44,$45,$46,$47,$48
    ) ON CONFLICT (id) DO NOTHING
  `;

  const seedRphs = [
    [
      "rph_sk_1", "sch_sk_01", "usr_sk_guru1", 1, "2026-01-12", 1, "07:30", "08:30",
      "cls_sk_4b", "4 Bestari", 4, "SN", "Sains", "tt_sk_1",
      "Sains Hayat", "2.0 Manusia", JSON.stringify(["2.1"]), JSON.stringify(["2.1.1", "2.1.2"]),
      "2.1 Pernafasan manusia.",
      "2.1.1 Mengenal pasti organ yang terlibat dalam proses pernafasan manusia.\n2.1.2 Memerihalkan proses pernafasan dari aspek laluan udara dan pertukaran gas.",
      "Pada akhir PdPc, murid dapat mengenal pasti sekurang-kurangnya 3 organ pernafasan manusia dan melakar laluan udara dengan betul.",
      "Murid dapat melabel hidung, trakea dan peparu pada gambar rajah serta menerangkan laluan udara semasa menarik dan menghembus nafas.",
      "Guru meminta murid meletakkan tangan di dada dan menarik nafas dalam-dalam, lalu bersoal jawab tentang pergerakan dada.",
      "1. Murid menonton simulasi 3D sistem pernafasan pada skrin LCD.\n2. Secara berkumpulan (Gallery Walk), murid melabel organ pernafasan dan laluan udara pada kertas sebak.\n3. Murid membentangkan hasil kerja dan rakan memberi maklum balas.",
      "Guru merumuskan laluan udara pernafasan menggunakan Exit Ticket dan memberikan latihan pengukuhan dalam buku aktiviti.",
      JSON.stringify(["Buku Teks KPM", "Slaid Pembentangan / LCD", "Lembaran Kerja"]),
      JSON.stringify(["Sains dan Teknologi", "Nilai Murni"]),
      JSON.stringify(["Menganalisis", "Peta Alir (Flow Map)"]),
      JSON.stringify(["Gallery Walk", "Exit Ticket"]),
      JSON.stringify(["Pemerhatian", "Penulisan / Lembaran Kerja"]),
      4,
      0, "", 1, 31, 32, 28, 3,
      "3 orang murid dibimbing secara berfokus menggunakan kad gambar berlabel pada waktu pemulihan.",
      "28/31 orang murid mencapai objektif pembelajaran dan diberikan latihan pengayaan.", 0, "",
      "DISAHKAN", "2026-01-16 12:15:00", "usr_sk_pk", "2026-01-16 15:30:00",
      "Syabas, RPH lengkap selaras DSKP KSSR Semakan dengan aktiviti PAK-21 yang jelas dan refleksi terperinci.", 1,
    ],
    [
      "rph_sk_2", "sch_sk_01", "usr_sk_guru1", 2, "2026-01-19", 1, "09:00", "10:00",
      "cls_sk_4c", "4 Cemerlang", 4, "MT", "Matematik", "tt_sk_2",
      "Nombor dan Operasi", "1.0 Nombor Bulat dan Operasi Asas", JSON.stringify(["1.1"]), JSON.stringify(["1.1.1"]),
      "1.1 Nilai nombor hingga 100 000.",
      "1.1.1 Menyatakan nombor hingga 100 000 dalam perkataan dan bentuk angka.",
      "Pada akhir PdPc, murid dapat membaca dan menulis sekurang-kurangnya 5 daripada 6 nombor hingga 100 000 dengan betul.",
      "Murid dapat menyebut nilai tempat puluh ribu serta menukar nombor daripada angka kepada perkataan dan sebaliknya.",
      "Guru menunjukkan kad nombor populasi penduduk daerah dan meminta murid cuba menyebut nombor tersebut.",
      "1. Penerangan carta nilai tempat hingga puluh ribu menggunakan papan putih mini.\n2. Aktiviti Think-Pair-Share: pasangan murid mencabut kad angka dan menulis dalam perkataan.\n3. Latihan berpandu pada lembaran kerja berperingkat.",
      "Kuiz pantas lisan 3 soalan dan rumusan nilai tempat oleh murid.",
      JSON.stringify(["Buku Teks KPM", "Kad Imbas / Kad Perkataan", "Papan Putih Mini"]),
      JSON.stringify(["Bahasa", "Pendidikan Kewangan"]),
      JSON.stringify(["Mengaplikasi"]),
      JSON.stringify(["Think-Pair-Share"]),
      JSON.stringify(["Lisan / Soal Jawab", "Penulisan / Lembaran Kerja"]),
      4,
      0, "", 1, 30, 30, 27, 3,
      "Bimbingan kumpulan kecil dengan jadual nilai tempat berwarna.",
      "27/30 murid dapat menulis nombor hingga 100 000 dengan tepat.", 0, "",
      "DIHANTAR", "2026-01-22 14:10:00", "usr_sk_pk", null, "", 0,
    ],
    [
      "rph_sk_3", "sch_sk_01", "usr_sk_guru2", 2, "2026-01-19", 1, "07:30", "08:30",
      "cls_sk_4c", "4 Cemerlang", 4, "BM", "Bahasa Melayu", "tt_sk_7",
      "Tema 1: Kemasyarakatan", "Unit 1: Jiran Tetangga", JSON.stringify(["1.1"]), JSON.stringify(["1.1.1"]),
      "1.1 Mendengar dan memberikan respons semasa berkomunikasi dalam situasi formal dan tidak formal.",
      "1.1.1 Mendengar, mengecam sebutan, dan menyebut sesuatu yang diujarkan semula dalam situasi tidak formal.",
      "Murid dapat mendengar dan menyebut semula dialog perbualan jiran dengan intonasi yang betul.",
      "Murid melakonkan dialog ringkas bersama rakan sekelas.",
      "Perbualan ringkas tentang jiran di kawasan rumah murid.",
      "1. Murid mendengar rakaman audio dialog.\n2. Latihan main peranan secara berpasangan.",
      "Rumusan nilai murni semangat kejiranan.",
      JSON.stringify(["Buku Teks KPM", "Video / Audio Digital (DELIMa)"]),
      JSON.stringify(["Bahasa", "Nilai Murni"]),
      JSON.stringify(["Mengaplikasi"]),
      JSON.stringify(["Role Play / Main Peranan"]),
      JSON.stringify(["Lisan / Soal Jawab"]),
      3,
      0, "", 0, 0, 30, 0, 0, "", "", 0, "",
      "PERLU_PINDAAN", "2026-01-21 16:00:00", "usr_sk_pk", "2026-01-22 09:05:00",
      "Mohon nyatakan Kriteria Kejayaan yang lebih terukur dan lengkapkan ruangan Refleksi/Impak selepas PdPc.", 0,
    ],
    [
      "rph_sk_4", "sch_sk_01", "usr_sk_guru1", 2, "2026-01-20", 2, "08:00", "09:00",
      "cls_sk_5a", "5 Amanah", 5, "SN", "Sains", "tt_sk_3",
      "Sains Fizikal", "5.0 Elektrik", JSON.stringify(["5.2"]), JSON.stringify(["5.2.1"]),
      "5.2 Litar bersiri dan litar selari.",
      "5.2.1 Mengenal pasti susunan mentol secara bersiri dan selari dalam litar elektrik lengkap.",
      "Pada akhir PdPc, murid dapat membina satu litar bersiri dan satu litar selari menggunakan kit elektrik dengan betul.",
      "Murid dapat membandingkan kecerahan mentol antara litar bersiri dan litar selari.",
      "Guru menyalakan dua lampu model rumah dan bertanya mengapa satu bilik masih menyala apabila satu mentol ditanggalkan.",
      "1. Murid dibahagikan kepada 6 kumpulan dengan kit litar elektrik.\n2. Setiap kumpulan membina litar bersiri dan litar selari berdasarkan kad tugasan.\n3. Murid merekod pemerhatian dalam peta buih berganda.",
      "Murid merumuskan kelebihan litar selari dalam pendawaian di rumah.",
      JSON.stringify(["Radas Makmal / Bahan Maujud", "Buku Teks KPM", "Lembaran Kerja"]),
      JSON.stringify(["Sains dan Teknologi", "Kreativiti dan Inovasi"]),
      JSON.stringify(["Menganalisis", "Peta Buih Berganda (Double Bubble)"]),
      JSON.stringify(["Pembentangan Kumpulan"]),
      JSON.stringify(["Pemerhatian", "Projek / Pembentangan"]),
      5,
      0, "", 0, 0, 34, 0, 0, "", "", 0, "",
      "DRAF", null, "usr_sk_pk", null, "", 0,
    ],
    [
      "rph_smk_1", "sch_smk_01", "usr_smk_guru1", 2, "2026-01-19", 1, "07:30", "08:30",
      "cls_smk_3a", "3 Amanah", 3, "MT", "Matematik", "tt_smk_1",
      "Nombor dan Operasi", "Bab 1: Indeks", JSON.stringify(["1.1", "1.2"]), JSON.stringify(["1.1.1", "1.2.1"]),
      "1.1 Tatatanda Indeks.\n1.2 Hukum Indeks.",
      "1.1.1 Mewakilkan pendaraban berulang dalam bentuk indeks.\n1.2.1 Menghubungkaitkan pendaraban nombor dalam bentuk indeks asas sama.",
      "Pada akhir PdPc, murid dapat menukar pendaraban berulang kepada bentuk indeks dan menyelesaikan 6 soalan hukum darab indeks.",
      "Murid dapat menyatakan asas dan indeks dengan tepat serta mengaplikasikan a^m x a^n = a^(m+n).",
      "Aktiviti cabaran lipatan kertas (2, 4, 8, 16, 32...) untuk menerbitkan konsep pendaraban berulang.",
      "1. Penerokaan pola hukum darab indeks secara berkumpulan (Round Table).\n2. Pembentangan dapatan kumpulan dan pengukuhan latihan KBAT.",
      "Exit Ticket 2 soalan pantas dan tugasan latihan buku teks m/s 8.",
      JSON.stringify(["Buku Teks KPM", "Slaid Pembentangan / LCD", "Papan Putih Mini"]),
      JSON.stringify(["Sains dan Teknologi", "Teknologi Maklumat dan Komunikasi (TMK)"]),
      JSON.stringify(["Mengaplikasi", "Menganalisis"]),
      JSON.stringify(["Round Table", "Exit Ticket"]),
      JSON.stringify(["Penulisan / Lembaran Kerja", "Kuiz / Ujian Ringkas"]),
      4,
      0, "", 1, 32, 33, 30, 2,
      "2 orang murid diberi latihan berpandu asas pendaraban berulang.",
      "30/32 murid menguasai hukum darab indeks dengan cemerlang.", 0, "",
      "DIHANTAR", "2026-01-22 11:30:00", "usr_smk_pengetua", null, "", 0,
    ],
  ];

  for (const r of seedRphs) {
    await pool.query(rphInsertSql, r);
  }

  // 10. RPT Documents
  const seedRpts = [
    ["rpt_sk_1", "sch_sk_01", "SN", "Tahun 4", "RPT Sains Tahun 4 KSSR Semakan 2026", "Minggu 1 – Minggu 42", "Inkuiri dalam Sains · Sains Hayat · Sains Fizikal", "Diselaraskan dengan Takwim KPM Kumpulan B 2026.", "RPT_SN_T4_2026.pdf", "En. Syafiq bin Roslan"],
    ["rpt_sk_2", "sch_sk_01", "MT", "Tahun 4", "RPT Matematik Tahun 4 KSSR Semakan 2026", "Minggu 1 – Minggu 42", "Nombor dan Operasi · Sukatan dan Geometri", "Merangkumi sisipan Pendidikan Kewangan & KBAT.", "RPT_MT_T4_2026.pdf", "En. Syafiq bin Roslan"],
    ["rpt_sk_3", "sch_sk_01", "BM", "Tahun 4", "RPT Bahasa Melayu Tahun 4 KSSR Semakan 2026", "Minggu 1 – Minggu 42", "Kemasyarakatan · Kesihatan · Kebudayaan", "Termasuk sisipan PKJR dan Sivik.", "RPT_BM_T4_2026.pdf", "Cikgu Ahmad Zaki bin Othman"],
    ["rpt_smk_1", "sch_smk_01", "MT", "Tingkatan 3", "RPT Matematik Tingkatan 3 KSSM 2026", "Minggu 1 – Minggu 42", "Indeks · Bentuk Piawai · Matematik Pengguna", "Diselaraskan dengan DSKP KSSM dan format UASA.", "RPT_MT_T3_2026.pdf", "Pn. Farah Nadia binti Karim"],
  ];
  for (const rpt of seedRpts) {
    await pool.query(
      `INSERT INTO rpt_documents (id, school_id, subject_code, level_label, title, week_range, bidang_tema, notes, file_ref, uploaded_by_name)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (id) DO NOTHING`,
      rpt
    );
  }

  // 11. Shared Resources
  const seedResources = [
    ["res_sk_1", "sch_sk_01", "Pekeliling Ikhtisas Bil. 3/1999: Penyediaan Rekod Pengajaran dan Pembelajaran", "PEKELILING", "UMUM", "Semua", "Garis panduan rasmi KPM berkaitan penyediaan RPT dan RPH guru.", "SPI_Bil3_1999_KPM.pdf", "usr_sk_admin", "En. Syafiq bin Roslan"],
    ["res_sk_2", "sch_sk_01", "Templat PBD & Rubrik Tahap Penguasaan TP1–TP6 Sains Tahap 2", "MODUL", "SN", "Tahun 4", "Borang transit PBD dan contoh instrumen pentaksiran bilik darjah.", "Rubrik_PBD_Sains_T2.xlsx", "usr_sk_guru1", "Cikgu Nurul Aina binti Hassan"],
    ["res_sk_3", "sch_sk_01", "Kit Aktiviti PAK-21 & Peta Pemikiran i-Think", "BBM", "UMUM", "Semua", "Himpunan 12 aktiviti pembelajaran abad ke-21 siap cetak untuk bilik darjah.", "Kit_PAK21_iThink.pdf", "usr_sk_pk", "En. Mohd Fairuz bin Razak"],
    ["res_smk_1", "sch_smk_01", "Modul Latihan KBAT Hukum Indeks Tingkatan 3", "MODUL", "MT", "Tingkatan 3", "Himpunan soalan berfokus UASA dan pemikiran aras tinggi.", "Modul_Indeks_T3.pdf", "usr_smk_guru1", "Cikgu Muhammad Hafiz bin Aziz"],
  ];
  for (const res of seedResources) {
    await pool.query(
      `INSERT INTO shared_resources (id, school_id, title, category, subject_code, level_label, description, url_or_ref, uploaded_by, uploaded_by_name)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT (id) DO NOTHING`,
      res
    );
  }

  // 12. Initial Audit Log
  await pool.query(
    `INSERT INTO audit_logs (id, school_id, actor_id, actor_name, action, target_type, target_id, details)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (id) DO NOTHING`,
    ["aud_1", "sch_sk_01", "usr_sk_pk", "En. Mohd Fairuz bin Razak", "SAHKAN_RPH", "RPH", "rph_sk_1", "Mengesahkan RPH Sains 4 Bestari (Minggu 1) milik Cikgu Nurul Aina."]
  );
}
