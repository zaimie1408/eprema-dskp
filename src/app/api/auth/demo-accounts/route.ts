import { NextResponse } from "next/server";
import { dbQuery } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  try {
    const schools = await dbQuery("SELECT * FROM schools ORDER BY portal_type ASC");
    const users = await dbQuery(
      `SELECT u.id, u.school_id, u.name, u.email, u.ic_no, u.role, u.jawatan, u.panitia, s.portal_type, s.name as school_name
       FROM users u
       JOIN schools s ON s.id = u.school_id
       WHERE u.is_active = 1
       ORDER BY s.portal_type ASC,
         CASE u.role WHEN 'GURU' THEN 1 WHEN 'PENTADBIR' THEN 2 ELSE 3 END,
         u.name ASC`
    );
    return NextResponse.json({ schools, users });
  } catch (err) {
    return NextResponse.json({ error: String(err), schools: [], users: [] }, { status: 500 });
  }
}
