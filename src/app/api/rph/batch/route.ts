import { NextResponse } from "next/server";
import { getAuthSession, logAudit } from "@/lib/auth";
import { dbExecute } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const action = String(body.action || "");
  const weekNumber = Number(body.week_number || 0);
  const nowIso = new Date().toISOString();

  if (action === "submit_week") {
    const count = await dbExecute(
      `UPDATE rph_records
       SET status = 'DIHANTAR', submitted_at = $1, updated_at = NOW()
       WHERE school_id = $2 AND teacher_id = $3 AND week_number = $4 AND status IN ('DRAF', 'PERLU_PINDAAN') AND is_locked = 0`,
      [nowIso, session.school.id, session.user.id, weekNumber]
    );

    await logAudit(
      session.school.id,
      session.user.id,
      session.user.name,
      "HANTAR_MINGGUAN",
      "WEEK",
      `M${weekNumber}`,
      `Menghantar ${count} rekod RPH bagi Minggu ${weekNumber}`
    );

    return NextResponse.json({ ok: true, count });
  }

  if (action === "verify_week") {
    if (session.user.role === "GURU") {
      return NextResponse.json({ error: "Hanya Pentadbir boleh membuat pengesahan pukal." }, { status: 403 });
    }
    const teacherId = String(body.teacher_id || "");
    const comment = String(body.reviewer_comment || "Disemak dan disahkan secara pukal mingguan.");
    const count = await dbExecute(
      `UPDATE rph_records
       SET status = 'DISAHKAN', is_locked = 1, reviewer_id = $1, reviewed_at = $2,
           reviewer_comment = $3, updated_at = NOW()
       WHERE school_id = $4 AND teacher_id = $5 AND week_number = $6 AND status = 'DIHANTAR'`,
      [session.user.id, nowIso, comment, session.school.id, teacherId, weekNumber]
    );

    await logAudit(
      session.school.id,
      session.user.id,
      session.user.name,
      "SAHKAN_PUKAL_MINGGUAN",
      "WEEK",
      `M${weekNumber}`,
      `Mengesahkan ${count} rekod RPH Minggu ${weekNumber} bagi guru ${teacherId}`
    );

    return NextResponse.json({ ok: true, count });
  }

  return NextResponse.json({ error: "Tindakan tidak sah" }, { status: 400 });
}
