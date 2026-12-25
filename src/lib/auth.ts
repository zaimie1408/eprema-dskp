import crypto from "node:crypto";
import { cookies } from "next/headers";
import { dbExecute, dbQueryOne, generateId } from "./db";
import { AuthSession, School, User } from "./types";

export const SESSION_COOKIE = "eprema_session";

export function normalizeIc(input: string): string {
  return input.replace(/[^0-9]/g, "");
}

export async function createSession(userId: string): Promise<string> {
  const token = crypto.randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  await dbExecute("INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, $3)", [
    token,
    userId,
    expiresAt,
  ]);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
  return token;
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await dbExecute("DELETE FROM sessions WHERE token = $1", [token]);
  }
  cookieStore.delete(SESSION_COOKIE);
}

export async function getAuthSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const row = await dbQueryOne<Record<string, unknown>>(
    `SELECT u.id, u.school_id, u.name, u.email, u.ic_no, u.role, u.jawatan, u.panitia, u.reviewer_id, u.is_active,
            r.name as reviewer_name,
            s.id as s_id, s.code as s_code, s.name as s_name, s.portal_type as s_portal_type,
            s.address as s_address, s.state as s_state, s.ppd as s_ppd, s.session_type as s_session_type, s.academic_year as s_academic_year
     FROM sessions sess
     JOIN users u ON u.id = sess.user_id
     JOIN schools s ON s.id = u.school_id
     LEFT JOIN users r ON r.id = u.reviewer_id
     WHERE sess.token = $1 AND sess.expires_at > NOW() AND u.is_active = 1`,
    [token]
  );

  if (!row) return null;

  const user: User = {
    id: String(row.id),
    school_id: String(row.school_id),
    name: String(row.name),
    email: String(row.email),
    ic_no: String(row.ic_no),
    role: row.role as User["role"],
    jawatan: String(row.jawatan),
    panitia: String(row.panitia),
    reviewer_id: row.reviewer_id ? String(row.reviewer_id) : null,
    reviewer_name: row.reviewer_name ? String(row.reviewer_name) : null,
    is_active: Number(row.is_active),
  };

  const school: School = {
    id: String(row.s_id),
    code: String(row.s_code),
    name: String(row.s_name),
    portal_type: row.s_portal_type as School["portal_type"],
    address: String(row.s_address),
    state: String(row.s_state),
    ppd: String(row.s_ppd),
    session_type: row.s_session_type as School["session_type"],
    academic_year: Number(row.s_academic_year),
  };

  return { user, school };
}

export async function logAudit(
  schoolId: string,
  actorId: string,
  actorName: string,
  action: string,
  targetType: string,
  targetId: string,
  details: string
) {
  await dbExecute(
    `INSERT INTO audit_logs (id, school_id, actor_id, actor_name, action, target_type, target_id, details)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [generateId("aud"), schoolId, actorId, actorName, action, targetType, targetId, details]
  );
}
