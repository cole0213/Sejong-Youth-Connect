import { NextResponse } from "next/server";
import { getDB, findUser, toPublicUser, memberCount, isMember } from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDB();
  const group = db.groups.find((g) => g.id === id);
  if (!group) return NextResponse.json({ error: "모임을 찾을 수 없습니다." }, { status: 404 });

  const me = await getCurrentUser();
  const isOwner = !!me && group.ownerId === me.id;

  const members = db.memberships
    .filter((m) => m.groupId === id)
    .map((m) => {
      const u = findUser(m.userId);
      return { role: m.role, user: u ? toPublicUser(u) : null };
    });

  const posts = db.posts
    .filter((p) => p.groupId === id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((p) => ({ ...p, nickname: findUser(p.userId)?.nickname ?? "?" }));

  const applications = isOwner
    ? db.applications
        .filter((a) => a.groupId === id)
        .map((a) => {
          const u = findUser(a.applicantId);
          return { ...a, applicant: u ? toPublicUser(u) : null };
        })
    : [];

  const myApplication = me
    ? db.applications.find((a) => a.groupId === id && a.applicantId === me.id) ?? null
    : null;

  const myInvite = me
    ? db.invites.find((iv) => iv.groupId === id && iv.inviteeId === me.id && iv.status === "SENT") ?? null
    : null;

  return NextResponse.json({
    group: {
      ...group,
      memberCount: memberCount(id),
      ownerNickname: findUser(group.ownerId)?.nickname ?? "?",
    },
    members,
    posts,
    applications,
    isOwner,
    isMember: me ? isMember(id, me.id) : false,
    myApplication,
    myInvite,
  });
}
