import { NextResponse } from "next/server";
import { getDB, nextId, save, nowISO, isMember, addNotification, type Application } from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const db = getDB();
  const group = db.groups.find((g) => g.id === id);
  if (!group) return NextResponse.json({ error: "모임을 찾을 수 없습니다." }, { status: 404 });
  if (isMember(id, user.id)) return NextResponse.json({ error: "이미 참여 중인 모임입니다." }, { status: 400 });
  if (db.applications.some((a) => a.groupId === id && a.applicantId === user.id && a.status === "PENDING")) {
    return NextResponse.json({ error: "이미 신청했습니다. 승인을 기다려 주세요." }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const app: Application = {
    id: nextId("app"),
    groupId: id,
    applicantId: user.id,
    message: body?.message ? String(body.message) : "",
    status: "PENDING",
    createdAt: nowISO(),
  };
  db.applications.push(app);
  save();
  addNotification(group.ownerId, "APPLICATION", `${user.nickname}님이 "${group.title}"에 참여 신청했어요.`, `/groups/${id}`);
  return NextResponse.json({ application: app });
}
