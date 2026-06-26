import { NextResponse } from "next/server";
import { getDB, nextId, save, nowISO, memberCount, isMember, addNotification } from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";

// 초대받은 사용자가 수락/거절
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const db = getDB();
  const invite = db.invites.find((iv) => iv.id === id);
  if (!invite) return NextResponse.json({ error: "초대를 찾을 수 없습니다." }, { status: 404 });
  if (invite.inviteeId !== user.id) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  if (invite.status !== "SENT") return NextResponse.json({ error: "이미 처리된 초대입니다." }, { status: 400 });

  const body = await req.json().catch(() => null);
  const action = body?.action;
  const group = db.groups.find((g) => g.id === invite.groupId);

  if (action === "accept") {
    if (!group) return NextResponse.json({ error: "모임을 찾을 수 없습니다." }, { status: 404 });
    if (memberCount(group.id) >= group.capacity) return NextResponse.json({ error: "정원이 가득 찼습니다." }, { status: 400 });
    invite.status = "ACCEPTED";
    if (!isMember(group.id, user.id)) {
      db.memberships.push({ id: nextId("mem"), groupId: group.id, userId: user.id, role: "MEMBER", joinedAt: nowISO() });
    }
    addNotification(group.ownerId, "NOTICE", `${user.nickname}님이 초대를 수락해 "${group.title}"에 합류했어요.`, `/groups/${group.id}`);
  } else if (action === "decline") {
    invite.status = "DECLINED";
  } else {
    return NextResponse.json({ error: "action은 accept 또는 decline이어야 합니다." }, { status: 400 });
  }
  save();
  return NextResponse.json({ ok: true });
}
