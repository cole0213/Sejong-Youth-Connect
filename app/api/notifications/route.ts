import { NextResponse } from "next/server";
import { getDB, save } from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const items = getDB()
    .notifications.filter((n) => n.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return NextResponse.json({ notifications: items, unread: items.filter((n) => !n.read).length });
}

// 읽음 처리: { id } 지정 시 해당 알림, 없으면 전체
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const db = getDB();
  if (body?.id) {
    const n = db.notifications.find((x) => x.id === body.id && x.userId === user.id);
    if (n) n.read = true;
  } else {
    db.notifications.filter((n) => n.userId === user.id).forEach((n) => (n.read = true));
  }
  save();
  return NextResponse.json({ ok: true });
}
