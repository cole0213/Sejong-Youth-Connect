import { NextResponse } from "next/server";
import { getDB, nextId, save, nowISO, memberCount, findUser, type Group } from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";

function serialize(g: Group) {
  return {
    ...g,
    memberCount: memberCount(g.id),
    ownerNickname: findUser(g.ownerId)?.nickname ?? "?",
  };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const region = searchParams.get("region");
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  let list = getDB().groups.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (category) list = list.filter((g) => g.categoryCode === category);
  if (region) list = list.filter((g) => g.regionId === region);
  if (q) {
    list = list.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.tags.some((t) => t.toLowerCase().includes(q))
    );
  }
  return NextResponse.json({ groups: list.map(serialize) });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  const { title, type, categoryCode, tags, description, regionId, isOnline, capacity, requiredTags } = body;
  if (!title || !categoryCode || !type) {
    return NextResponse.json({ error: "제목·유형·카테고리는 필수입니다." }, { status: 400 });
  }

  const db = getDB();
  const group: Group = {
    id: nextId("group"),
    ownerId: user.id,
    title: String(title),
    type,
    categoryCode,
    tags: Array.isArray(tags) ? tags : [],
    description: String(description || ""),
    regionId: regionId || undefined,
    isOnline: !!isOnline,
    capacity: Math.max(2, Number(capacity) || 6),
    requiredTags: Array.isArray(requiredTags) ? requiredTags : [],
    recruitStatus: "OPEN",
    createdAt: nowISO(),
  };
  db.groups.push(group);
  db.memberships.push({
    id: nextId("mem"), groupId: group.id, userId: user.id, role: "OWNER", joinedAt: nowISO(),
  });
  save();
  return NextResponse.json({ group: serialize(group) });
}
