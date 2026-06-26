import { NextResponse } from "next/server";
import { getDB, memberCount, findUser } from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";
import { scoreGroup } from "@/lib/recommend";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const db = getDB();
  const myGroupIds = new Set(db.memberships.filter((m) => m.userId === user.id).map((m) => m.groupId));

  const scored = db.groups
    .filter((g) => g.recruitStatus === "OPEN" && !myGroupIds.has(g.id))
    .map((g) => scoreGroup(g, user, memberCount(g.id)))
    .sort((a, b) => b.score - a.score);

  return NextResponse.json({
    items: scored.map((s) => ({
      group: {
        ...s.group,
        memberCount: memberCount(s.group.id),
        ownerNickname: findUser(s.group.ownerId)?.nickname ?? "?",
      },
      score: s.score,
      reasons: s.reasons,
    })),
  });
}
