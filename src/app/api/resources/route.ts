import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { dbExecute, dbQuery, generateId } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [rpts, resources] = await Promise.all([
    dbQuery("SELECT * FROM rpt_documents WHERE school_id = $1 ORDER BY created_at DESC", [
      session.school.id,
    ]),
    dbQuery("SELECT * FROM shared_resources WHERE school_id = $1 ORDER BY created_at DESC", [
      session.school.id,
    ]),
  ]);

  return NextResponse.json({ rpts, resources });
}

export async function POST(req: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();

  if (body.kind === "rpt") {
    const id = generateId("rpt");
    await dbExecute(
      `INSERT INTO rpt_documents (id, school_id, subject_code, level_label, title, week_range, bidang_tema, notes, file_ref, uploaded_by_name)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        id,
        session.school.id,
        String(body.subject_code || "BM"),
        String(body.level_label || "Tahun 4"),
        String(body.title || "RPT Baharu"),
        String(body.week_range || "Minggu 1 – Minggu 42"),
        String(body.bidang_tema || ""),
        String(body.notes || ""),
        String(body.file_ref || "RPT_2026.pdf"),
        session.user.name,
      ]
    );
    return NextResponse.json({ ok: true, id });
  }

  const id = generateId("res");
  await dbExecute(
    `INSERT INTO shared_resources (id, school_id, title, category, subject_code, level_label, description, url_or_ref, uploaded_by, uploaded_by_name)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [
      id,
      session.school.id,
      String(body.title || "Bahan PdPc"),
      String(body.category || "BBM"),
      String(body.subject_code || "UMUM"),
      String(body.level_label || "Semua"),
      String(body.description || ""),
      String(body.url_or_ref || ""),
      session.user.id,
      session.user.name,
    ]
  );

  return NextResponse.json({ ok: true, id });
}

export async function DELETE(req: Request) {
  const session = await getAuthSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const kind = searchParams.get("kind") || "resource";
  if (!id) return NextResponse.json({ error: "ID diperlukan" }, { status: 400 });

  if (kind === "rpt") {
    await dbExecute("DELETE FROM rpt_documents WHERE id = $1 AND school_id = $2", [
      id,
      session.school.id,
    ]);
  } else {
    await dbExecute("DELETE FROM shared_resources WHERE id = $1 AND school_id = $2", [
      id,
      session.school.id,
    ]);
  }
  return NextResponse.json({ ok: true });
}
