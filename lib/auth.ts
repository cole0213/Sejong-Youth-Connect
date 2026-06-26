import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "./crypto";
import { findUser, type User } from "./store";

// Next 15에서 cookies()는 비동기
export async function getCurrentUser(): Promise<User | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  const userId = verifySession(raw);
  if (!userId) return null;
  return findUser(userId) ?? null;
}

// 만 나이 계산 (가입 시 만 19세 이상만 허용 — 명세 11.4 MIN)
export function calcAge(birthDate: string, ref: Date = new Date()): number {
  const b = new Date(birthDate);
  if (isNaN(b.getTime())) return -1;
  let age = ref.getFullYear() - b.getFullYear();
  const m = ref.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && ref.getDate() < b.getDate())) age--;
  return age;
}

export const MIN_AGE = 19;
