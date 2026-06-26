import { NextResponse } from "next/server";
import {
  getDB, nextId, save, nowISO, isMember, findUser, memberIds, setChatRead, unreadCount, type Message,
} from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";

// 채팅: 멤버만. GET 시 읽음 처리 + 메시지별 안읽음 인원 수(카톡식) 반환.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!isMember(id, user.id)) return NextResponse.json({ error: "멤버만 채팅할 수 있습니다." }, { status: 403 });

  setChatRead(id, user.id, nowISO()); // 보는 순간 읽음

  const db = getDB();
  const messages = db.messages
    .filter((m) => m.groupId === id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((m) => ({
      ...m,
      nickname: findUser(m.userId)?.nickname ?? "?",
      unread: unreadCount(id, m.userId, m.createdAt),
    }));
  return NextResponse.json({ messages, memberCount: memberIds(id).length });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!isMember(id, user.id)) return NextResponse.json({ error: "멤버만 채팅할 수 있습니다." }, { status: 403 });

  const body = await req.json().catch(() => null);
  const text = body?.body;
  if (!text || !String(text).trim()) return NextResponse.json({ error: "내용을 입력하세요." }, { status: 400 });

  const msg: Message = {
    id: nextId("msg"), groupId: id, userId: user.id, body: String(text).trim(), createdAt: nowISO(),
  };
  getDB().messages.push(msg);
  setChatRead(id, user.id, msg.createdAt); // 보낸 사람은 읽음(save 포함)

  return NextResponse.json({
    message: { ...msg, nickname: user.nickname, unread: unreadCount(id, msg.userId, msg.createdAt) },
  });
}
