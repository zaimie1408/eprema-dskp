import { NextResponse } from "next/server";
import { getAuthSession, logAudit } from "@/lib/auth";
import { dbExecute, dbQueryOne } from "@/lib/db";

export const runtime = "nodejs";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json();

  const existing = await dbQueryOne<Record<string, unknown>>(
    "SELECT * FROM rph_records WHERE id = $1 AND school_id = $2",
    [id, session.school.id]
  );

  if (!existing) {
    return NextResponse.json({ error: "Rekod RPH tidak dijumpai." }, { status: 404 });
  }

  const action = String(body.action || "update");
  const nowIso = new Date().toISOString();

  // 1. QC / Reviewer Actions
  if (action === "verify" || action === "reject" || action === "unverify") {
    if (session.user.role === "GURU") {
      return NextResponse.json(
        { error: "Hanya Pentadbir/Pengesah boleh menyemak RPH." },
        { status: 403 }
      );
    }

    if (action === "verify") {
      await dbExecute(
        `UPDATE rph_records
         SET status = 'DISAHKAN', is_locked = 1, reviewer_id = $1, reviewed_at = $2,
             reviewer_comment = $3, updated_at = NOW()
         WHERE id = $4`,
        [session.user.id, nowIso, String(body.reviewer_comment || "Disemak dan disahkan."), id]
      );

      await logAudit(
        session.school.id,
        session.user.id,
        session.user.name,
        "SAHKAN_RPH",
        "RPH",
        id,
        `Mengesahkan RPH ${existing.subject_name} ${existing.class_name} (${existing.lesson_date})`
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "reject") {
      await dbExecute(
        `UPDATE rph_records
         SET status = 'PERLU_PINDAAN', is_locked = 0, reviewer_id = $1, reviewed_at = $2,
             reviewer_comment = $3, updated_at = NOW()
         WHERE id = $4`,
        [session.user.id, nowIso, String(body.reviewer_comment || "Sila buat pindaan."), id]
      );

      await logAudit(
        session.school.id,
        session.user.id,
        session.user.name,
        "MINTA_PINDAAN_RPH",
        "RPH",
        id,
        `Meminta pindaan RPH ${existing.subject_name} ${existing.class_name}: ${body.reviewer_comment || ""}`
      );
      return NextResponse.json({ ok: true });
    }

    if (action === "unverify") {
      await dbExecute(
        `UPDATE rph_records
         SET status = 'DRAF', is_locked = 0, reviewer_comment = $1, updated_at = NOW()
         WHERE id = $2`,
        [String(body.reviewer_comment || "Pengesahan dibatalkan untuk pindaan guru."), id]
      );

      await logAudit(
        session.school.id,
        session.user.id,
        session.user.name,
        "BATAL_PENGESAHAN_RPH",
        "RPH",
        id,
        `Membatalkan pengesahan & membuka kunci RPH ${existing.subject_name} ${existing.class_name}`
      );
      return NextResponse.json({ ok: true });
    }
  }

  if (String(existing.teacher_id) !== session.user.id && session.user.role !== "PENYELARAS") {
    return NextResponse.json(
      { error: "Anda tidak mempunyai kebenaran mengedit RPH ini." },
      { status: 403 }
    );
  }

  // 2. Reflection Quick-Update
  if (action === "reflection") {
    if (Number(existing.is_locked) === 1) {
      return NextResponse.json(
        { error: "RPH telah disahkan & dikunci. Hubungi pentadbir untuk buka kunci." },
        { status: 409 }
      );
    }
    await dbExecute(
      `UPDATE rph_records
       SET refleksi_completed = 1, hadir_count = $1, total_murid = $2,
           capai_objektif_count = $3, belum_capai_count = $4,
           tindakan_susulan = $5, refleksi_catatan = $6,
           pdpc_ditangguh = $7, ditangguh_sebab = $8,
           updated_at = NOW()
       WHERE id = $9`,
      [
        Number(body.hadir_count || 0),
        Number(body.total_murid || existing.total_murid || 30),
        Number(body.capai_objektif_count || 0),
        Number(body.belum_capai_count || 0),
        String(body.tindakan_susulan || ""),
        String(body.refleksi_catatan || ""),
        body.pdpc_ditangguh ? 1 : 0,
        String(body.ditangguh_sebab || ""),
        id,
      ]
    );
    return NextResponse.json({ ok: true });
  }

  // 3. Submit Single RPH
  if (action === "submit") {
    if (Number(existing.is_locked) === 1) {
      return NextResponse.json({ error: "RPH sudah disahkan." }, { status: 409 });
    }
    await dbExecute(
      `UPDATE rph_records SET status = 'DIHANTAR', submitted_at = $1, updated_at = NOW() WHERE id = $2`,
      [nowIso, id]
    );
    await logAudit(
      session.school.id,
      session.user.id,
      session.user.name,
      "HANTAR_RPH",
      "RPH",
      id,
      `Menghantar RPH ${existing.subject_name} ${existing.class_name} untuk semakan`
    );
    return NextResponse.json({ ok: true });
  }

  // 4. Full RPH Edit
  if (Number(existing.is_locked) === 1) {
    return NextResponse.json(
      { error: "RPH telah disahkan dan dikunci oleh pentadbir (e-PreMA Lock)." },
      { status: 409 }
    );
  }

  const nextStatus = body.submitNow
    ? "DIHANTAR"
    : existing.status === "PERLU_PINDAAN"
    ? "DRAF"
    : String(existing.status);
  const submittedAt = body.submitNow ? nowIso : existing.submitted_at;

  await dbExecute(
    `UPDATE rph_records SET
      week_number = $1, lesson_date = $2, day_of_week = $3, start_time = $4, end_time = $5,
      class_id = $6, class_name = $7, level_num = $8, subject_code = $9, subject_name = $10,
      bidang_tema = $11, tajuk = $12, sk_codes = $13, sp_codes = $14, sk_text = $15, sp_text = $16,
      objektif_pembelajaran = $17, kriteria_kejayaan = $18,
      aktiviti_induksi = $19, aktiviti_utama = $20, aktiviti_penutup = $21,
      bbm = $22, emk = $23, kbat_ithink = $24, pak21 = $25, pbd_kaedah = $26, pbd_tp_target = $27,
      is_cuti = $28, cuti_reason = $29,
      refleksi_completed = $30, hadir_count = $31, total_murid = $32, capai_objektif_count = $33, belum_capai_count = $34,
      tindakan_susulan = $35, refleksi_catatan = $36, pdpc_ditangguh = $37, ditangguh_sebab = $38,
      status = $39, submitted_at = $40, updated_at = NOW()
    WHERE id = $41`,
    [
      Number(body.week_number ?? existing.week_number),
      String(body.lesson_date ?? existing.lesson_date),
      Number(body.day_of_week ?? existing.day_of_week),
      String(body.start_time ?? existing.start_time),
      String(body.end_time ?? existing.end_time),
      String(body.class_id ?? existing.class_id),
      String(body.class_name ?? existing.class_name),
      Number(body.level_num ?? existing.level_num),
      String(body.subject_code ?? existing.subject_code),
      String(body.subject_name ?? existing.subject_name),
      String(body.bidang_tema ?? existing.bidang_tema),
      String(body.tajuk ?? existing.tajuk),
      JSON.stringify(Array.isArray(body.sk_codes) ? body.sk_codes : JSON.parse(String(existing.sk_codes || "[]"))),
      JSON.stringify(Array.isArray(body.sp_codes) ? body.sp_codes : JSON.parse(String(existing.sp_codes || "[]"))),
      String(body.sk_text ?? existing.sk_text),
      String(body.sp_text ?? existing.sp_text),
      String(body.objektif_pembelajaran ?? existing.objektif_pembelajaran),
      String(body.kriteria_kejayaan ?? existing.kriteria_kejayaan),
      String(body.aktiviti_induksi ?? existing.aktiviti_induksi),
      String(body.aktiviti_utama ?? existing.aktiviti_utama),
      String(body.aktiviti_penutup ?? existing.aktiviti_penutup),
      JSON.stringify(Array.isArray(body.bbm) ? body.bbm : JSON.parse(String(existing.bbm || "[]"))),
      JSON.stringify(Array.isArray(body.emk) ? body.emk : JSON.parse(String(existing.emk || "[]"))),
      JSON.stringify(Array.isArray(body.kbat_ithink) ? body.kbat_ithink : JSON.parse(String(existing.kbat_ithink || "[]"))),
      JSON.stringify(Array.isArray(body.pak21) ? body.pak21 : JSON.parse(String(existing.pak21 || "[]"))),
      JSON.stringify(Array.isArray(body.pbd_kaedah) ? body.pbd_kaedah : JSON.parse(String(existing.pbd_kaedah || "[]"))),
      Number(body.pbd_tp_target ?? existing.pbd_tp_target),
      body.is_cuti ? 1 : 0,
      String(body.cuti_reason ?? existing.cuti_reason),
      body.refleksi_completed ? 1 : 0,
      Number(body.hadir_count ?? existing.hadir_count),
      Number(body.total_murid ?? existing.total_murid),
      Number(body.capai_objektif_count ?? existing.capai_objektif_count),
      Number(body.belum_capai_count ?? existing.belum_capai_count),
      String(body.tindakan_susulan ?? existing.tindakan_susulan),
      String(body.refleksi_catatan ?? existing.refleksi_catatan),
      body.pdpc_ditangguh ? 1 : 0,
      String(body.ditangguh_sebab ?? existing.ditangguh_sebab),
      nextStatus,
      submittedAt ? String(submittedAt) : null,
      id,
    ]
  );

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const existing = await dbQueryOne<Record<string, unknown>>(
    "SELECT * FROM rph_records WHERE id = $1 AND school_id = $2",
    [id, session.school.id]
  );

  if (!existing) return NextResponse.json({ error: "Tidak dijumpai" }, { status: 404 });
  if (Number(existing.is_locked) === 1) {
    return NextResponse.json({ error: "RPH yang telah disahkan tidak boleh dipadam." }, { status: 409 });
  }
  if (String(existing.teacher_id) !== session.user.id && session.user.role !== "PENYELARAS") {
    return NextResponse.json({ error: "Tiada kebenaran" }, { status: 403 });
  }

  await dbExecute("DELETE FROM rph_records WHERE id = $1", [id]);
  return NextResponse.json({ ok: true });
}
