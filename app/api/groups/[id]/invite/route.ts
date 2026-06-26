import { NextResponse } from "next/server";
import { getDB, nextId, save, nowISO, isMember, findUser, addNotification, type Invite } from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";

// 개설자가 후보에게 "먼저 연락"(역제안 초대)
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const db = getDB();
  const group = db.groups.find((g) => g.id === id);
  if (!group) return NextResponse.json({ error: "모임을 찾을 수 없습니다." }, { status: 404 });
  if (group.ownerId !== user.id) return NextResponse.json({ error: "개설자만 초대할 수 있습니다." }, { status: 403 });

  const body = await req.json().catch(() => null);
  const inviteeId = body?.userId;
  if (!inviteeId || !findUser(inviteeId)) return NextResponse.json({ error: "대상 사용자를 찾을 수 없습니다." }, { status: 400 });
  if (isMember(id, inviteeId)) return NextResponse.json({ error: "이미 멤버입니다." }, { status: 400 });
  if (db.invites.some((iv) => iv.groupId === id && iv.inviteeId === inviteeId && iv.status === "SENT")) {
    return NextResponse.json({ error: "이미 초대했습니다." }, { status: 400 });
  }

  const invite: Invite = { id: nextId("invite"), groupId: id, inviteeId, status: "SENT", createdAt: nowISO() };
  db.invites.push(invite);
  save();
  addNotification(inviteeId, "INVITE", `"${group.title}" 모임에서 먼저 연락이 왔어요! 빈자리 제안을 확인하세요. 💌`, `/groups/${id}`);
  return NextResponse.json({ invite });
}
