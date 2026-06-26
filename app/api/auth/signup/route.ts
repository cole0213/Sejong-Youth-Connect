import { NextResponse } from "next/server";
import {
  getDB, findUserByEmail, nextId, save, toPublicUser, nowISO, type User,
} from "@/lib/store";
import { hashPassword, signSession, SESSION_COOKIE } from "@/lib/crypto";
import { calcAge, MIN_AGE } from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });

  const {
    email, password, nickname, gender, birthDate, phone,
    purposeCodes, interestTags, regionId, locationShareOn,
  } = body;

  if (!email || !password || !nickname || !birthDate) {
    return NextResponse.json({ error: "필수 항목(이메일·비밀번호·닉네임·생년월일)을 입력하세요." }, { status: 400 });
  }
  if (String(password).length < 8) {
    return NextResponse.json({ error: "비밀번호는 8자 이상이어야 합니다." }, { status: 400 });
  }
  const age = calcAge(String(birthDate));
  if (age < MIN_AGE) {
    return NextResponse.json({ error: `만 ${MIN_AGE}세 미만은 가입할 수 없습니다.` }, { status: 400 });
  }
  if (findUserByEmail(String(email))) {
    return NextResponse.json({ error: "이미 가입된 이메일입니다." }, { status: 409 });
  }

  const db = getDB();
  const isSchool = String(email).toLowerCase().endsWith(".ac.kr");
  const user: User = {
    id: nextId("user"),
    email: String(email),
    passwordHash: hashPassword(String(password)),
    nickname: String(nickname),
    gender: gender || "UNDISCLOSED",
    birthDate: String(birthDate),
    phone: phone || undefined,
    purposeCodes: Array.isArray(purposeCodes) ? purposeCodes : [],
    interestTags: Array.isArray(interestTags) ? interestTags : [],
    regionId: regionId || undefined,
    locationShareOn: !!locationShareOn,
    badges: isSchool ? ["SCHOOL"] : [],
    createdAt: nowISO(),
  };
  db.users.push(user);
  save();

  const res = NextResponse.json({ user: toPublicUser(user) });
  res.cookies.set(SESSION_COOKIE, signSession(user.id), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 14,
  });
  return res;
}
