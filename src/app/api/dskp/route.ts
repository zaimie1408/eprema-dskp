import { NextResponse } from "next/server";
import { getAuthSession, logAudit } from "@/lib/auth";
import { dbExecute, dbQuery, generateId } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const subjectCode = searchParams.get("subject");
  const levelNum = searchParams.get("level");
  const query = searchParams.get("q")?.trim().toLowerCase();

  let sql = "SELECT * FROM dskp_standards WHERE portal_type = $1";
  const params: unknown[] = [session.school.portal_type];

  if (subjectCode && subjectCode !== "ALL") {
    params.push(subjectCode);
    sql += ` AND subject_code = $${params.length}`;
  }
  if (levelNum && levelNum !== "ALL") {
    params.push(Number(levelNum));
    sql += ` AND level_num = $${params.length}`;
  }
  sql += " ORDER BY subject_code ASC, level_num ASC, sk_code ASC, sp_code ASC";

  const rows = await dbQuery<Record<string, unknown>>(sql, params);

  const formatted = rows
    .map((r): Record<string, unknown> => ({
      ...r,
      tp_descriptors: JSON.parse(String(r.tp_descriptors || "[]")),
    }))
    .filter((r) => {
      if (!query) return true;
      const hay = `${String(r.bidang_tema)} ${String(r.tajuk)} ${String(r.sk_code)} ${String(r.sk_text)} ${String(r.sp_code)} ${String(r.sp_text)}`.toLowerCase();
      return hay.includes(query);
    });

  return NextResponse.json({ standards: formatted });
}

export async function POST(req: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const id = generateId("dskp");

  const levelNum = Number(body.level_num || 1);
  const levelLabel =
    session.school.portal_type === "SK" ? `Tahun ${levelNum}` : `Tingkatan ${levelNum}`;

  const tpList =
    Array.isArray(body.tp_descriptors) && body.tp_descriptors.length > 0
      ? body.tp_descriptors
      : [
          "TP1: Mengetahui asas konsep.",
          "TP2: Memahami konsep dengan bimbingan.",
          "TP3: Mengaplikasikan kemahiran dalam situasi biasa.",
          "TP4: Menganalisis dengan sistematik.",
          "TP5: Menilai dan menyelesaikan masalah baharu.",
          "TP6: Mencipta secara kreatif dan menjadi contoh.",
        ];

  await dbExecute(
    `INSERT INTO dskp_standards (id, portal_type, subject_code, level_num, level_label, bidang_tema, tajuk, sk_code, sk_text, sp_code, sp_text, tp_descriptors)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [
      id,
      session.school.portal_type,
      String(body.subject_code),
      levelNum,
      levelLabel,
      String(body.bidang_tema || ""),
      String(body.tajuk || ""),
      String(body.sk_code || ""),
      String(body.sk_text || ""),
      String(body.sp_code || ""),
      String(body.sp_text || ""),
      JSON.stringify(tpList),
    ]
  );

  await logAudit(
    session.school.id,
    session.user.id,
    session.user.name,
    "TAMBAH_DSKP",
    "DSKP",
    id,
    `Menambah DSKP ${body.subject_code} ${levelLabel} (${body.sp_code})`
  );

  return NextResponse.json({ ok: true, id });
}
