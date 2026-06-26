// ── 클라이언트로 내려줄 취업 소식 아이템 ─────────────────────────────────
export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  tag: string;
  source: string;
  url: string;
  matched: boolean;
}

interface Headline {
  title: string;
  link: string;
  source: string;
}

// 구글 뉴스 RSS에서 실제 최신 기사 제목 수집 (무료, API 키 불필요)
async function fetchRss(query: string, limit = 8): Promise<Headline[]> {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=ko&gl=KR&ceid=KR:ko`;
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; SejongYouthConnect/0.1)" },
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) return [];
  const xml = await res.text();
  const out: Headline[] = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/g;
  const strip = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]+>/g, "").trim();
  let m: RegExpExecArray | null;
  while ((m = itemRe.exec(xml)) && out.length < limit) {
    const block = m[1];
    const title = strip(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "");
    const link = (block.match(/<link>([\s\S]*?)<\/link>/)?.[1] || "").trim();
    const source = strip(block.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] || "");
    if (title) out.push({ title, link, source });
  }
  return out;
}

async function fetchGoogleNews(queries: string[], totalLimit = 30): Promise<Headline[]> {
  const results = await Promise.all(queries.map((q) => fetchRss(q).catch(() => [])));
  const seen = new Set<string>();
  const merged: Headline[] = [];
  for (const list of results) {
    for (const h of list) {
      const key = h.title.replace(/\s+/g, "");
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(h);
    }
  }
  return merged.slice(0, totalLimit);
}

function parseJsonArray(text: string): any[] {
  let t = text.trim();
  t = t.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  const start = t.indexOf("[");
  const end = t.lastIndexOf("]");
  if (start >= 0 && end > start) t = t.slice(start, end + 1);
  try {
    const v = JSON.parse(t);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

// LLM이 반환한 분류 문자열을 고정 분류로 정규화(탭 난립 방지)
function normalizeTag(t: string): string {
  const s = (t || "").trim();
  if (/공모|해커톤|대회|경진|논문/.test(s)) return "공모전";
  if (/자격|시험|기사|기능사|자격증/.test(s)) return "자격증";
  if (/창업|스타트업|투자|ir/i.test(s)) return "창업";
  if (/어학|토익|토스|영어|일본어|jlpt|opic|hsk/i.test(s)) return "어학";
  if (/취업|채용|일자리|구인|신입|인턴|면접/.test(s)) return "채용";
  for (const c of ["공모전", "자격증", "창업", "어학", "채용"]) if (s.includes(c)) return c;
  return "기타";
}

// Solar(Upstage) LLM으로 수집한 제목을 청년 취업용으로 요약·분류·개인화
async function curateWithSolar(
  headlines: Headline[],
  interests: string[],
  max: number,
  focus?: string
): Promise<NewsItem[]> {
  const key = process.env.SOLAR_API_KEY;
  if (!key) throw new Error("no SOLAR_API_KEY");
  const base = process.env.SOLAR_BASE_URL || "https://api.upstage.ai/v1";
  const model = process.env.SOLAR_MODEL || "solar-pro";

  const list = headlines.map((h, i) => `${i}. ${h.title}${h.source ? ` (${h.source})` : ""}`).join("\n");
  const focusLine = focus
    ? `\n사용자가 '${focus}'를 검색했다. '${focus}'와 직접 관련된 항목을 우선 선별하라.`
    : "";

  const body = {
    model,
    stream: false,
    messages: [
      {
        role: "system",
        content:
          "너는 한국 청년의 취업·자격증·공모전·창업 정보를 큐레이션하는 도우미다. 입력된 인터넷 뉴스 제목 중 청년의 취업/진로/스펙에 실질적으로 도움이 되는 것만 선별해 한국어로 간결히 요약·분류한다. 광고성·무관 기사는 제외한다. 반드시 JSON 배열만 출력한다.",
      },
      {
        role: "user",
        content:
          `사용자 관심 분야: ${interests.join(", ") || "전반"}${focusLine}\n\n` +
          `다음은 인터넷에서 수집한 뉴스 제목 목록이다(index 포함):\n${list}\n\n` +
          `위에서 도움되는 항목을 최대 ${max}개 선별해 아래 형식의 JSON 배열로만 답하라. ` +
          `사용자 관심분야(또는 검색어)와 관련되면 matched를 true로 한다.\n` +
          `[{"idx":번호,"title":"간결한 한국어 제목","summary":"1~2문장 요약","tag":"분류(채용/자격증/공모전/창업/어학/기타 중)","matched":true}]`,
      },
    ],
  };

  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`solar ${res.status}`);
  const data = await res.json();
  const content: string = data?.choices?.[0]?.message?.content ?? "";
  const arr = parseJsonArray(content);

  const items: NewsItem[] = [];
  const used = new Set<number>();
  for (const o of arr) {
    const idx = Number(o?.idx);
    const h = headlines[idx];
    if (!h || used.has(idx)) continue;
    used.add(idx);
    items.push({
      id: `live_${idx}`,
      title: String(o.title || h.title),
      summary: String(o.summary || ""),
      tag: normalizeTag(o.tag),
      source: h.source || "뉴스",
      url: h.link || "",
      matched: !!o.matched,
    });
    if (items.length >= max) break;
  }
  return items;
}

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 오케스트레이션: RSS 수집 → Solar 큐레이션. fresh=true면 헤드라인을 섞어 매번 다른 결과.
export async function getJobNews(
  queries: string[],
  interests: string[],
  max = 15,
  focus?: string,
  fresh = false
): Promise<NewsItem[]> {
  let headlines = await fetchGoogleNews(queries, 30);
  if (headlines.length === 0) throw new Error("no headlines");
  if (fresh) headlines = shuffle(headlines).slice(0, 24); // 새로고침 시 다른 표본으로 큐레이션
  return curateWithSolar(headlines, interests, max, focus);
}
