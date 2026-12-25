import { NextResponse } from "next/server";
import { getAuthSession, logAudit } from "@/lib/auth";
import { dbExecute, dbQuery, dbQueryOne, generateId, hashPassword } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const week = Number(searchParams.get("week") || 2);

  const [teachers, rphStats, auditLogs] = await Promise.all([
    dbQuery<Record<string, unknown>>(
      `SELECT u.id, u.name, u.jawatan, u.panitia, u.role, u.reviewer_id, r.name as reviewer_name
       FROM users u
       LEFT JOIN users r ON r.id = u.reviewer_id
       WHERE u.school_id = $1 AND u.is_active = 1 AND u.role IN ('GURU', 'PENYELARAS')
       ORDER BY u.name ASC`,
      [session.school.id]
    ),
    dbQuery<Record<string, unknown>>(
      `SELECT teacher_id,
              COUNT(*)::int as total,
              SUM(CASE WHEN status = 'DISAHKAN' THEN 1 ELSE 0 END)::int as disahkan,
              SUM(CASE WHEN status = 'DIHANTAR' THEN 1 ELSE 0 END)::int as dihantar,
              SUM(CASE WHEN status = 'PERLU_PINDAAN' THEN 1 ELSE 0 END)::int as perlu_pindaan,
              SUM(CASE WHEN status = 'DRAF' THEN 1 ELSE 0 END)::int as draf,
              SUM(CASE WHEN refleksi_completed = 1 THEN 1 ELSE 0 END)::int as refleksi_siap
       FROM rph_records
       WHERE school_id = $1 AND week_number = $2
       GROUP BY teacher_id`,
      [session.school.id, week]
    ),
    dbQuery(
      "SELECT * FROM audit_logs WHERE school_id = $1 ORDER BY created_at DESC LIMIT 40",
      [session.school.id]
    ),
  ]);

  const statMap = new Map(rphStats.map((s) => [String(s.teacher_id), s]));

  const compliance = teachers.map((t) => {
    const s = statMap.get(String(t.id));
    const total = Number(s?.total || 0);
    const disahkan = Number(s?.disahkan || 0);
    const dihantar = Number(s?.dihantar || 0);
    const perlu_pindaan = Number(s?.perlu_pindaan || 0);
    const draf = Number(s?.draf || 0);
    const refleksi_siap = Number(s?.refleksi_siap || 0);
    let summaryStatus = "BELUM_HANTAR";
    if (total > 0 && disahkan === total) summaryStatus = "SELESAI_DISAHKAN";
    else if (perlu_pindaan > 0) summaryStatus = "PERLU_PINDAAN";
    else if (dihantar > 0 || disahkan > 0) summaryStatus = "DIHANTAR";
    else if (draf > 0) summaryStatus = "DRAF";

    return {
      ...t,
      total,
      disahkan,
      dihantar,
      perlu_pindaan,
      draf,
      refleksi_siap,
      summaryStatus,
    };
  });

  return NextResponse.json({ week, compliance, auditLogs });
}

export async function POST(req: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role === "GURU") {
    return NextResponse.json({ error: "Akses Penyelaras / Pentadbir sahaja." }, { status: 403 });
  }

  const body = await req.json();
  const action = String(body.action || "");

  if (action === "update_school") {
    await dbExecute(
      `UPDATE schools SET name = $1, code = $2, address = $3, state = $4, ppd = $5, session_type = $6, academic_year = $7 WHERE id = $8`,
      [
        String(body.name || session.school.name),
        String(body.code || session.school.code),
        String(body.address || ""),
        String(body.state || ""),
        String(body.ppd || ""),
        String(body.session_type || "PAGI"),
        Number(body.academic_year || 2026),
        session.school.id,
      ]
    );
    await logAudit(
      session.school.id,
      session.user.id,
      session.user.name,
      "KEMASKINI_SEKOLAH",
      "SCHOOL",
      session.school.id,
      "Mengemaskini maklumat sekolah"
    );
    return NextResponse.json({ ok: true });
  }

  if (action === "add_class") {
    const id = generateId("cls");
    const levelNum = Number(body.level_num || 1);
    const levelLabel =
      session.school.portal_type === "SK" ? `Tahun ${levelNum}` : `Tingkatan ${levelNum}`;
    await dbExecute(
      `INSERT INTO classes (id, school_id, name, level_label, level_num, student_count) VALUES ($1,$2,$3,$4,$5,$6)`,
      [id, session.school.id, String(body.name), levelLabel, levelNum, Number(body.student_count || 30)]
    );
    return NextResponse.json({ ok: true, id });
  }

  if (action === "add_user") {
    const id = generateId("usr");
    const password = String(body.password || "kpm2026");
    await dbExecute(
      `INSERT INTO users (id, school_id, name, email, ic_no, password_hash, role, jawatan, panitia, reviewer_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        id,
        session.school.id,
        String(body.name),
        String(body.email),
        String(body.ic_no || ""),
        hashPassword(password),
        String(body.role || "GURU"),
        String(body.jawatan || "Guru Akademik Biasa"),
        String(body.panitia || ""),
        body.reviewer_id ? String(body.reviewer_id) : null,
      ]
    );
    await logAudit(
      session.school.id,
      session.user.id,
      session.user.name,
      "TAMBAH_PENGGUNA",
      "USER",
      id,
      `Mendaftar ${body.name} (${body.role})`
    );
    return NextResponse.json({ ok: true, id });
  }

  if (action === "assign_reviewer") {
    await dbExecute("UPDATE users SET reviewer_id = $1 WHERE id = $2 AND school_id = $3", [
      body.reviewer_id ? String(body.reviewer_id) : null,
      String(body.user_id),
      session.school.id,
    ]);
    return NextResponse.json({ ok: true });
  }

  if (action === "add_week") {
    const id = generateId("wk");
    const num = Number(body.week_number);
    await dbExecute(
      `INSERT INTO academic_weeks (id, school_id, week_number, label, start_date, end_date, is_holiday, holiday_name, submission_deadline)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        id,
        session.school.id,
        num,
        String(body.label || `Minggu ${num}`),
        String(body.start_date),
        String(body.end_date),
        body.is_holiday ? 1 : 0,
        body.holiday_name ? String(body.holiday_name) : null,
        String(body.submission_deadline || body.end_date),
      ]
    );
    return NextResponse.json({ ok: true, id });
  }

  if (action === "add_slot") {
    const id = generateId("slot");
    const maxRow = await dbQueryOne<{ m: number }>(
      "SELECT COALESCE(MAX(slot_order), 0)::int as m FROM time_slots WHERE school_id = $1",
      [session.school.id]
    );
    await dbExecute(
      `INSERT INTO time_slots (id, school_id, slot_order, label, start_time, end_time, session, is_break)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        id,
        session.school.id,
        Number(maxRow?.m || 0) + 1,
        String(body.label),
        String(body.start_time),
        String(body.end_time),
        String(body.session || "PAGI"),
        body.is_break ? 1 : 0,
      ]
    );
    return NextResponse.json({ ok: true, id });
  }

  return NextResponse.json({ error: "Tindakan admin tidak dikenali" }, { status: 400 });
}
