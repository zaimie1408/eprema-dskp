import { NextResponse } from "next/server";
import { dbQuery, hashPassword } from "@/lib/db";
import { createSession, normalizeIc, logAudit } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const identifier = String(body.identifier || body.email || "").trim();
    const password = String(body.password || "").trim();
    const portalType = body.portalType ? String(body.portalType) : null;

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Sila masukkan No. KP / Emel dan Kata Laluan." },
        { status: 400 }
      );
    }

    const normalizedIc = normalizeIc(identifier);
    const passHash = hashPassword(password);

    const rows = await dbQuery<Record<string, unknown>>(
      `SELECT u.*, s.portal_type, s.name as school_name
       FROM users u
       JOIN schools s ON s.id = u.school_id
       WHERE u.is_active = 1`
    );

    const matched = rows.find((r) => {
      if (portalType && r.portal_type !== portalType) return false;
      const emailMatch = String(r.email).toLowerCase() === identifier.toLowerCase();
      const icMatch = normalizedIc.length >= 6 && normalizeIc(String(r.ic_no)) === normalizedIc;
      return (emailMatch || icMatch) && String(r.password_hash) === passHash;
    });

    if (!matched) {
      return NextResponse.json(
        { error: "No. KP / Emel atau kata laluan tidak sah bagi portal yang dipilih." },
        { status: 401 }
      );
    }

    await createSession(String(matched.id));
    await logAudit(
      String(matched.school_id),
      String(matched.id),
      String(matched.name),
      "LOG_MASUK",
      "USER",
      String(matched.id),
      `Log masuk ke portal ${matched.portal_type}`
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
