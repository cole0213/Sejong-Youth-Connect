import { NextResponse } from "next/server";
import { getDB, nextId, save, nowISO, type RequiredSpec } from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const specs = getDB().specs.filter((s) => s.userId === user.id);
  return NextResponse.json({ specs });
}

// 필요 스펙(받고 싶은 제안 조건) 등록 → 조건에 맞는 모임 빈자리에서 먼저 연락이 옴
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body?.categoryCode) return NextResponse.json({ error: "카테고리를 선택하세요." }, { status: 400 });

  const db = getDB();
  const spec: RequiredSpec = {
    id: nextId("spec"),
    userId: user.id,
    categoryCode: String(body.categoryCode),
    tags: Array.isArray(body.tags) ? body.tags : [],
    regionId: body.regionId || undefined,
    note: body.note ? String(body.note) : undefined,
    receiveOn: body.receiveOn !== false,
    createdAt: nowISO(),
  };
  db.specs.push(spec);
  save();
  return NextResponse.json({ spec });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const db = getDB();
  const idx = db.specs.findIndex((s) => s.id === id && s.userId === user.id);
  if (idx < 0) return NextResponse.json({ error: "찾을 수 없습니다." }, { status: 404 });
  db.specs.splice(idx, 1);
  save();
  return NextResponse.json({ ok: true });
}
