import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { dbExecute, hashPassword } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await getAuthSession();
    if (!session) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }
    return NextResponse.json({ authenticated: true, ...session });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await getAuthSession();
  if (!session) {
    return NextResponse.json({ error: "Tidak dibenarkan" }, { status: 401 });
  }
  const body = await req.json();

  const name = String(body.name || session.user.name).trim();
  const jawatan = String(body.jawatan || session.user.jawatan).trim();
  const panitia = String(body.panitia || session.user.panitia).trim();

  await dbExecute("UPDATE users SET name = $1, jawatan = $2, panitia = $3 WHERE id = $4", [
    name,
    jawatan,
    panitia,
    session.user.id,
  ]);

  if (body.newPassword && String(body.newPassword).trim().length >= 4) {
    await dbExecute("UPDATE users SET password_hash = $1 WHERE id = $2", [
      hashPassword(String(body.newPassword).trim()),
      session.user.id,
    ]);
  }

  return NextResponse.json({ ok: true });
}
