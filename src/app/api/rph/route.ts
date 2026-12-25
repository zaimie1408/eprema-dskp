import { NextResponse } from "next/server";
import { getAuthSession, logAudit } from "@/lib/auth";
import { dbExecute, dbQuery, dbQueryOne, generateId } from "@/lib/db";

export const runtime = "nodejs";

function parseRphRow(r: Record<string, unknown>) {
  return {
    ...r,
    sk_codes: JSON.parse(String(r.sk_codes || "[]")),
    sp_codes: JSON.parse(String(r.sp_codes || "[]")),
    bbm: JSON.parse(String(r.bbm || "[]")),
    emk: JSON.parse(String(r.emk || "[]")),
    kbat_ithink: JSON.parse(String(r.kbat_ithink || "[]")),
    pak21: JSON.parse(String(r.pak21 || "[]")),
    pbd_kaedah: JSON.parse(String(r.pbd_kaedah || "[]")),
  };
}

export async function GET(req: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const scope = searchParams.get("scope") || "mine";
  const week = searchParams.get("week");
  const status = searchParams.get("status");
  const teacherId = searchParams.get("teacherId");

  let sql = `
    SELECT r.*, u.name as teacher_name, u.jawatan as teacher_jawatan, rev.name as reviewer_name
    FROM rph_records r
    JOIN users u ON u.id = r.teacher_id
    LEFT JOIN users rev ON rev.id = r.reviewer_id
    WHERE r.school_id = $1
  `;
  const params: unknown[] = [session.school.id];

  if (scope === "mine") {
    params.push(session.user.id);
    sql += ` AND r.teacher_id = $${params.length}`;
  } else if (scope === "review") {
    if (session.user.role === "GURU") {
      return NextResponse.json({ error: "Akses Pentadbir sahaja" }, { status: 403 });
    }
    if (teacherId && teacherId !== "ALL") {
      params.push(teacherId);
      sql += ` AND r.teacher_id = $${params.length}`;
    }
  } else if (scope === "school") {
    if (session.user.role === "GURU") {
      params.push(session.user.id);
      sql += ` AND r.teacher_id = $${params.length}`;
    } else if (teacherId && teacherId !== "ALL") {
      params.push(teacherId);
      sql += ` AND r.teacher_id = $${params.length}`;
    }
  }

  if (week && week !== "ALL") {
    params.push(Number(week));
    sql += ` AND r.week_number = $${params.length}`;
  }
  if (status && status !== "ALL") {
    params.push(status);
    sql += ` AND r.status = $${params.length}`;
  }

  sql += " ORDER BY r.lesson_date DESC, r.start_time ASC";

  const rows = await dbQuery<Record<string, unknown>>(sql, params);
  return NextResponse.json({ records: rows.map(parseRphRow) });
}

export async function POST(req: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const id = generateId("rph");

  let reviewerId = session.user.reviewer_id;
  if (!reviewerId) {
    const adminRow = await dbQueryOne<{ id: string }>(
      "SELECT id FROM users WHERE school_id = $1 AND role = 'PENTADBIR' LIMIT 1",
      [session.school.id]
    );
    reviewerId = adminRow?.id ?? null;
  }

  const classRow = body.class_id
    ? await dbQueryOne<Record<string, unknown>>("SELECT * FROM classes WHERE id = $1", [
        String(body.class_id),
      ])
    : undefined;

  const subjectRow = body.subject_code
    ? await dbQueryOne<Record<string, unknown>>(
        "SELECT * FROM subjects WHERE portal_type = $1 AND code = $2",
        [session.school.portal_type, String(body.subject_code)]
      )
    : undefined;

  const status = body.submitNow ? "DIHANTAR" : "DRAF";
  const submittedAt = body.submitNow ? new Date().toISOString() : null;

  await dbExecute(
    `INSERT INTO rph_records (
      id, school_id, teacher_id, week_number, lesson_date, day_of_week, start_time, end_time,
      class_id, class_name, level_num, subject_code, subject_name, timetable_entry_id,
      bidang_tema, tajuk, sk_codes, sp_codes, sk_text, sp_text,
      objektif_pembelajaran, kriteria_kejayaan, aktiviti_induksi, aktiviti_utama, aktiviti_penutup,
      bbm, emk, kbat_ithink, pak21, pbd_kaedah, pbd_tp_target,
      is_cuti, cuti_reason, refleksi_completed, hadir_count, total_murid, capai_objektif_count, belum_capai_count,
      tindakan_susulan, refleksi_catatan, pdpc_ditangguh, ditangguh_sebab,
      status, submitted_at, reviewer_id, cloned_from_id
    ) VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,
      $9,$10,$11,$12,$13,$14,
      $15,$16,$17,$18,$19,$20,
      $21,$22,$23,$24,$25,
      $26,$27,$28,$29,$30,$31,
      $32,$33,$34,$35,$36,$37,$38,
      $39,$40,$41,$42,
      $43,$44,$45,$46
    )`,
    [
      id,
      session.school.id,
      session.user.id,
      Number(body.week_number || 2),
      String(body.lesson_date || new Date().toISOString().slice(0, 10)),
      Number(body.day_of_week || 1),
      String(body.start_time || "07:30"),
      String(body.end_time || "08:30"),
      String(body.class_id || classRow?.id || ""),
      String(body.class_name || classRow?.name || "Kelas"),
      Number(body.level_num || classRow?.level_num || 4),
      String(body.subject_code || "BM"),
      String(body.subject_name || subjectRow?.name_bm || body.subject_code || "Subjek"),
      body.timetable_entry_id ? String(body.timetable_entry_id) : null,
      String(body.bidang_tema || ""),
      String(body.tajuk || ""),
      JSON.stringify(Array.isArray(body.sk_codes) ? body.sk_codes : []),
      JSON.stringify(Array.isArray(body.sp_codes) ? body.sp_codes : []),
      String(body.sk_text || ""),
      String(body.sp_text || ""),
      String(body.objektif_pembelajaran || ""),
      String(body.kriteria_kejayaan || ""),
      String(body.aktiviti_induksi || ""),
      String(body.aktiviti_utama || ""),
      String(body.aktiviti_penutup || ""),
      JSON.stringify(Array.isArray(body.bbm) ? body.bbm : []),
      JSON.stringify(Array.isArray(body.emk) ? body.emk : []),
      JSON.stringify(Array.isArray(body.kbat_ithink) ? body.kbat_ithink : []),
      JSON.stringify(Array.isArray(body.pak21) ? body.pak21 : []),
      JSON.stringify(Array.isArray(body.pbd_kaedah) ? body.pbd_kaedah : []),
      Number(body.pbd_tp_target || 4),
      body.is_cuti ? 1 : 0,
      String(body.cuti_reason || ""),
      body.refleksi_completed ? 1 : 0,
      Number(body.hadir_count || 0),
      Number(body.total_murid || classRow?.student_count || 30),
      Number(body.capai_objektif_count || 0),
      Number(body.belum_capai_count || 0),
      String(body.tindakan_susulan || ""),
      String(body.refleksi_catatan || ""),
      body.pdpc_ditangguh ? 1 : 0,
      String(body.ditangguh_sebab || ""),
      status,
      submittedAt,
      reviewerId,
      body.cloned_from_id ? String(body.cloned_from_id) : null,
    ]
  );

  await logAudit(
    session.school.id,
    session.user.id,
    session.user.name,
    body.cloned_from_id ? "GUNA_SEMULA_RPH" : "BINA_RPH",
    "RPH",
    id,
    `${body.cloned_from_id ? "Guna semula" : "Bina"} RPH ${body.subject_code} (${body.class_name || classRow?.name}) Minggu ${body.week_number}`
  );

  return NextResponse.json({ ok: true, id });
}
