import { NextResponse } from "next/server";
import { getDB, save, toPublicUser } from "@/lib/store";
import { getCurrentUser } from "@/lib/auth";

// 데모용 학교 인증: 이메일이 .ac.kr 이면 즉시 대학생 뱃지 부여.
// (실제 명세는 인증코드 메일 발송·검증 흐름 — MVP 데모에서는 생략)
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  if (!user.email.toLowerCase().endsWith(".ac.kr")) {
    return NextResponse.json(
      { error: "학교(.ac.kr) 이메일 계정만 대학생 인증이 가능합니다. (데모)" },
      { status: 400 }
    );
  }
  const db = getDB();
  const u = db.users.find((x) => x.id === user.id)!;
  if (!u.badges.includes("SCHOOL")) {
    u.badges.push("SCHOOL");
    save();
  }
  return NextResponse.json({ user: toPublicUser(u) });
}
