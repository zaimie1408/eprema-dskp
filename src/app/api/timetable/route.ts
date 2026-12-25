import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { dbExecute, dbQuery, generateId } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const teacherId = searchParams.get("teacherId") || session.user.id;

  const entries = await dbQuery(
    `SELECT te.*,
            ts1.start_time, ts1.label as slot_label, ts1.slot_order as start_order,
            ts2.end_time, ts2.slot_order as end_order,
            c.name as class_name, c.level_label, c.level_num, c.student_count,
            s.name_bm as subject_name, s.color as subject_color
     FROM timetable_entries te
     JOIN time_slots ts1 ON ts1.id = te.time_slot_id
     JOIN time_slots ts2 ON ts2.id = te.end_slot_id
     JOIN classes c ON c.id = te.class_id
     LEFT JOIN subjects s ON s.code = te.subject_code AND s.portal_type = $1
     WHERE te.school_id = $2 AND te.teacher_id = $3
     ORDER BY te.day_of_week ASC, ts1.slot_order ASC`,
    [session.school.portal_type, session.school.id, teacherId]
  );

  return NextResponse.json({ entries });
}

export async function POST(req: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const id = generateId("tt");
  const teacherId =
    session.user.role === "PENYELARAS" && body.teacher_id
      ? String(body.teacher_id)
      : session.user.id;

  await dbExecute(
    `INSERT INTO timetable_entries (id, school_id, teacher_id, day_of_week, time_slot_id, end_slot_id, class_id, subject_code, room)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [
      id,
      session.school.id,
      teacherId,
      Number(body.day_of_week),
      String(body.time_slot_id),
      String(body.end_slot_id || body.time_slot_id),
      String(body.class_id),
      String(body.subject_code),
      String(body.room || "Bilik Darjah"),
    ]
  );

  return NextResponse.json({ ok: true, id });
}

export async function DELETE(req: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID diperlukan" }, { status: 400 });

  if (session.user.role === "PENYELARAS") {
    await dbExecute("DELETE FROM timetable_entries WHERE id = $1 AND school_id = $2", [
      id,
      session.school.id,
    ]);
  } else {
    await dbExecute("DELETE FROM timetable_entries WHERE id = $1 AND teacher_id = $2", [
      id,
      session.user.id,
    ]);
  }

  return NextResponse.json({ ok: true });
}
