import { NextResponse } from "next/server";
import { getDB, memberCount, findUser } from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const db = getDB();
  const groups = db.memberships
    .filter((m) => m.userId === user.id)
    .map((m) => {
      const g = db.groups.find((x) => x.id === m.groupId);
      if (!g) return null;
      return {
        ...g,
        role: m.role,
        memberCount: memberCount(g.id),
        ownerNickname: findUser(g.ownerId)?.nickname ?? "?",
      };
    })
    .filter(Boolean);
  return NextResponse.json({ groups });
}
