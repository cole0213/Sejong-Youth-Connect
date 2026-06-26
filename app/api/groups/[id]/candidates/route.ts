import { NextResponse } from "next/server";
import { getDB, findUser, toPublicUser } from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";
import { specMatchesGroup } from "@/lib/recommend";

// 역매칭: 이 모임의 모집요건/태그에 부합하는 "필요 스펙 등록 사용자"(개설자 전용)
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const db = getDB();
  const group = db.groups.find((g) => g.id === id);
  if (!group) return NextResponse.json({ error: "모임을 찾을 수 없습니다." }, { status: 404 });
  if (group.ownerId !== user.id) return NextResponse.json({ error: "개설자만 볼 수 있습니다." }, { status: 403 });

  const memberIds = new Set(db.memberships.filter((m) => m.groupId === id).map((m) => m.userId));
  const invitedIds = new Set(db.invites.filter((iv) => iv.groupId === id && iv.status !== "DECLINED").map((iv) => iv.inviteeId));

  const candidates = [];
  for (const spec of db.specs) {
    if (!specMatchesGroup(spec, group)) continue;
    if (memberIds.has(spec.userId) || invitedIds.has(spec.userId)) continue;
    const u = findUser(spec.userId);
    if (!u) continue;
    candidates.push({
      user: toPublicUser(u),
      spec: { tags: spec.tags, note: spec.note, regionId: spec.regionId },
    });
  }
  return NextResponse.json({ candidates });
}
