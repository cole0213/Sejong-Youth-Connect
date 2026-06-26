import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDB } from "@/lib/store";
import { categoryName } from "@/lib/catalog";
import { JOB_NEWS } from "@/lib/jobnews";
import { getJobNews, type NewsItem } from "@/lib/solar";

export const dynamic = "force-dynamic";

const MAX = 15;
const TTL = 10 * 60 * 1000;
const cache = new Map<string, { at: number; items: NewsItem[]; mode: string }>();

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const fresh = searchParams.get("fresh") === "1";

  const db = getDB();
  // 필요 스펙은 '수신 ON'인 것만 반영(역제안 수신 토글 존중)
  const specs = db.specs.filter((s) => s.userId === user.id && s.receiveOn);
  const specTags = Array.from(new Set(specs.flatMap((s) => s.tags)));
  const specCats = Array.from(new Set(specs.map((s) => s.categoryCode)));
  const purposes = new Set(user.purposeCodes);
  const matchCats = new Set<string>([...user.purposeCodes, ...specCats]);

  // Solar 개인화용 관심 키워드(목적 + 관심태그 + 필요 스펙)
  const interests = Array.from(
    new Set([
      ...user.purposeCodes.map(categoryName),
      ...user.interestTags,
      ...specCats.map(categoryName),
      ...specTags,
    ])
  );

  // ── 폴백(샘플) 구성 ──────────────────────────────────────────────
  let fallback: NewsItem[] = JOB_NEWS.map((n) => ({
    id: n.id,
    title: n.title,
    summary: n.summary,
    tag: n.tag,
    source: n.source,
    url: "",
    matched: n.categoryCodes.some((c) => matchCats.has(c)),
  }));
  if (q) {
    const needle = q.toLowerCase();
    fallback = fallback.filter((n) =>
      `${n.title}${n.summary}${n.tag}`.toLowerCase().includes(needle)
    );
  }
  fallback = fallback.sort((a, b) => Number(b.matched) - Number(a.matched)).slice(0, MAX);

  // ── 쿼리/포커스 구성 ─────────────────────────────────────────────
  let queries: string[];
  let focus: string | undefined;
  if (q) {
    queries = [q, `${q} 취업`, `${q} 모집`];
    focus = q;
  } else {
    queries = ["청년 취업"];
    if (purposes.has("CERT")) queries.push("자격증 시험 채용");
    if (purposes.has("DEV")) queries.push("개발자 신입 채용");
    if (purposes.has("STARTUP")) queries.push("청년 창업 지원사업");
    if (purposes.has("CONTEST")) queries.push("대학생 공모전");
    if (purposes.has("LANG")) queries.push("토익 취업");
    if (purposes.has("JOB")) queries.push("공공기관 채용");
    // 필요 스펙 반영: 등록한 분야/태그를 쿼리에 추가
    if (specCats.includes("CONTEST")) queries.push("공모전 모집");
    if (specCats.includes("STARTUP")) queries.push("창업 지원사업");
    for (const t of specTags) queries.push(t); // 구체 태그(예: 해커톤, 백엔드/서버)
  }
  queries = Array.from(new Set(queries)).slice(0, 6);

  if (!process.env.SOLAR_API_KEY) {
    return NextResponse.json({ items: fallback, mode: "sample" });
  }

  // 캐시 키는 실제 사용된 쿼리 조합 기준(스펙 카테고리까지 정확히 반영)
  const cacheKey = q ? `q:${q.toLowerCase()}` : `def:${[...queries].sort().join("|")}`;
  const hit = cache.get(cacheKey);
  if (!fresh && hit && Date.now() - hit.at < TTL) {
    return NextResponse.json({ items: hit.items, mode: hit.mode });
  }

  try {
    const items = await getJobNews(queries, interests, MAX, focus, fresh);
    if (items.length > 0) {
      // 맞춤(관심사 일치) 항목을 상위로 — 폴백과 노출 동작 통일
      items.sort((a, b) => Number(b.matched) - Number(a.matched));
      if (cache.size >= 100) {
        const oldest = cache.keys().next().value; // 가장 오래된 엔트리 제거(무한 증가 방지)
        if (oldest) cache.delete(oldest);
      }
      cache.set(cacheKey, { at: Date.now(), items, mode: "live" });
      return NextResponse.json({ items, mode: "live" });
    }
  } catch {
    // 실패 시 폴백
  }
  return NextResponse.json({ items: fallback, mode: "sample" });
}
