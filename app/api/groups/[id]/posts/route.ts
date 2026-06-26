import { NextResponse } from "next/server";
import { getDB, nextId, save, nowISO, isMember, findUser, type Post } from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";

// 게시판(공지·글) — 채팅과 별개. 최신 글이 위로.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const posts = getDB()
    .posts.filter((p) => p.groupId === id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((p) => ({ ...p, nickname: findUser(p.userId)?.nickname ?? "?" }));
  return NextResponse.json({ posts });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!isMember(id, user.id)) return NextResponse.json({ error: "멤버만 글을 쓸 수 있습니다." }, { status: 403 });

  const body = await req.json().catch(() => null);
  const text = body?.body;
  if (!text || !String(text).trim()) return NextResponse.json({ error: "내용을 입력하세요." }, { status: 400 });

  const post: Post = {
    id: nextId("post"), groupId: id, userId: user.id, body: String(text).trim(), createdAt: nowISO(),
  };
  getDB().posts.push(post);
  save();
  return NextResponse.json({ post: { ...post, nickname: user.nickname } });
}
