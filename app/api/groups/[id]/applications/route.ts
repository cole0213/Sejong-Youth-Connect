import { NextResponse } from "next/server";
import { getDB, nextId, save, nowISO, memberCount, addNotification } from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";

// 개설자가 신청을 승인/반려
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const db = getDB();
  const group = db.groups.find((g) => g.id === id);
  if (!group) return NextResponse.json({ error: "모임을 찾을 수 없습니다." }, { status: 404 });
  if (group.ownerId !== user.id) return NextResponse.json({ error: "개설자만 처리할 수 있습니다." }, { status: 403 });

  const body = await req.json().catch(() => null);
  const applicationId = body?.applicationId;
  const action = body?.action;
  const app = db.applications.find((a) => a.id === applicationId && a.groupId === id);
  if (!app) return NextResponse.json({ error: "신청을 찾을 수 없습니다." }, { status: 404 });
  if (app.status !== "PENDING") return NextResponse.json({ error: "이미 처리된 신청입니다." }, { status: 400 });

  if (action === "approve") {
    if (memberCount(id) >= group.capacity) {
      return NextResponse.json({ error: "정원이 가득 찼습니다." }, { status: 400 });
    }
    app.status = "APPROVED";
    db.memberships.push({ id: nextId("mem"), groupId: id, userId: app.applicantId, role: "MEMBER", joinedAt: nowISO() });
    if (memberCount(id) >= group.capacity) group.recruitStatus = "FULL";
    addNotification(app.applicantId, "APPROVED", `"${group.title}" 참여가 승인되었어요! 🎉`, `/groups/${id}`);
  } else if (action === "reject") {
    app.status = "REJECTED";
    addNotification(app.applicantId, "REJECTED", `"${group.title}" 참여가 반려되었어요.`, `/groups/${id}`);
  } else {
    return NextResponse.json({ error: "action은 approve 또는 reject여야 합니다." }, { status: 400 });
  }
  save();
  return NextResponse.json({ ok: true });
}
