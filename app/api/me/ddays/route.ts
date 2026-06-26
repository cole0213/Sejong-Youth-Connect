import { NextResponse } from "next/server";
import { getDB, nextId, save, nowISO, type DDay } from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const ddays = getDB()
    .ddays.filter((d) => d.userId === user.id)
    .sort((a, b) => a.date.localeCompare(b.date));
  return NextResponse.json({ ddays });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body?.title || !body?.date) {
    return NextResponse.json({ error: "제목과 날짜를 입력하세요." }, { status: 400 });
  }
  const db = getDB();
  const dd: DDay = {
    id: nextId("dday"),
    userId: user.id,
    title: String(body.title),
    date: String(body.date),
    type: ["EXAM", "CONTEST", "ETC"].includes(body.type) ? body.type : "ETC",
    createdAt: nowISO(),
  };
  db.ddays.push(dd);
  save();
  return NextResponse.json({ dday: dd });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  const db = getDB();
  const idx = db.ddays.findIndex((d) => d.id === id && d.userId === user.id);
  if (idx < 0) return NextResponse.json({ error: "찾을 수 없습니다." }, { status: 404 });
  db.ddays.splice(idx, 1);
  save();
  return NextResponse.json({ ok: true });
}
