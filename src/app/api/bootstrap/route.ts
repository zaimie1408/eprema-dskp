import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { dbQuery } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await getAuthSession();
    if (!session) {
      return NextResponse.json({ error: "Sila log masuk terlebih dahulu." }, { status: 401 });
    }

    const { school, user } = session;

    const [weeks, timeSlots, classes, subjects, users] = await Promise.all([
      dbQuery("SELECT * FROM academic_weeks WHERE school_id = $1 ORDER BY week_number ASC", [school.id]),
      dbQuery("SELECT * FROM time_slots WHERE school_id = $1 ORDER BY slot_order ASC", [school.id]),
      dbQuery("SELECT * FROM classes WHERE school_id = $1 ORDER BY level_num ASC, name ASC", [school.id]),
      dbQuery("SELECT * FROM subjects WHERE portal_type = $1 ORDER BY name_bm ASC", [school.portal_type]),
      dbQuery(
        `SELECT u.id, u.school_id, u.name, u.email, u.ic_no, u.role, u.jawatan, u.panitia, u.reviewer_id, u.is_active,
                r.name as reviewer_name
         FROM users u
         LEFT JOIN users r ON r.id = u.reviewer_id
         WHERE u.school_id = $1
         ORDER BY u.role ASC, u.name ASC`,
        [school.id]
      ),
    ]);

    return NextResponse.json({
      user,
      school,
      weeks,
      timeSlots,
      classes,
      subjects,
      users,
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
