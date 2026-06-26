"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useMe } from "./_client/useMe";
import { api } from "./_client/api";
import GroupCard from "./components/GroupCard";
import { categoryName } from "@/lib/catalog";

function ddayLabel(dateStr: string): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(dateStr);
  d.setHours(0, 0, 0, 0);
  const diff = Math.round((d.getTime() - today.getTime()) / 86400000);
  if (diff === 0) return "D-DAY";
  if (diff > 0) return `D-${diff}`;
  return `D+${-diff}`;
}

export default function Home() {
  const { me, loading } = useMe();
  const [rec, setRec] = useState<{ group: any; reasons: string[] }[]>([]);
  const [mine, setMine] = useState<any[]>([]);
  const [news, setNews] = useState<any[]>([]);
  const [newsMode, setNewsMode] = useState<string>("");
  const [newsLoading, setNewsLoading] = useState(true);
  const [newsPage, setNewsPage] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [ddays, setDdays] = useState<any[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [recLimit, setRecLimit] = useState(6);

  const [addOpen, setAddOpen] = useState(false);
  const [ddTitle, setDdTitle] = useState("");
  const [ddDate, setDdDate] = useState("");
  const [ddType, setDdType] = useState("EXAM");

  async function loadDdays() {
    const d = await fetch("/api/me/ddays").then((r) => r.json());
    setDdays(d.ddays || []);
  }

  useEffect(() => {
    if (!me) return;
    Promise.all([
      fetch("/api/recommend").then((r) => r.json()).catch(() => ({ items: [] })),
      fetch("/api/me/groups").then((r) => r.json()).catch(() => ({ groups: [] })),
      fetch("/api/me/ddays").then((r) => r.json()).catch(() => ({ ddays: [] })),
    ]).then(([r, g, dd]) => {
      setRec(r.items || []);
      setMine(g.groups || []);
      setDdays(dd.ddays || []);
      setLoaded(true);
    });
  }, [me]);

  // AI 취업 소식은 별도 로드(Solar 호출 지연을 페이지 전체와 분리). query 있으면 검색.
  const loadNews = useCallback((query?: string, fresh?: boolean) => {
    setNewsLoading(true);
    const term = query?.trim();
    const params = new URLSearchParams();
    if (term) params.set("q", term);
    if (fresh) params.set("fresh", "1");
    const qs = params.toString();
    fetch("/api/job-news" + (qs ? `?${qs}` : ""))
      .then((r) => r.json())
      .then((n) => {
        setNews(n.items || []);
        setNewsMode(n.mode || "");
        setNewsPage(0);
        setTagFilter("");
      })
      .catch(() => {})
      .finally(() => setNewsLoading(false));
  }, []);

  useEffect(() => {
    if (!me) return;
    loadNews();
  }, [me, loadNews]);

  function submitSearch(e: FormEvent) {
    e.preventDefault();
    const term = searchInput.trim();
    setActiveSearch(term);
    loadNews(term);
  }
  function clearSearch() {
    setSearchInput("");
    setActiveSearch("");
    loadNews();
  }

  async function addDday(e: FormEvent) {
    e.preventDefault();
    if (!ddTitle || !ddDate) return;
    await api("/api/me/ddays", "POST", { title: ddTitle, date: ddDate, type: ddType });
    setDdTitle("");
    setDdDate("");
    setAddOpen(false);
    loadDdays();
  }
  async function delDday(id: string) {
    await api("/api/me/ddays?id=" + id, "DELETE");
    loadDdays();
  }

  if (loading || !me) return <div className="empty">불러오는 중…</div>;

  const newsTags = Array.from(new Set(news.map((n) => n.tag)));
  const filteredNews = tagFilter ? news.filter((n) => n.tag === tagFilter) : news;
  const newsTotalPages = Math.max(1, Math.ceil(filteredNews.length / 3));

  return (
    <div className="home-page">
      {/* 상단: 다가오는 일정 D-day */}
      <section className="card dday-bar">
        <div className="dday-head">
          <b>📅 다가오는 일정 <span className="muted-sm">신청한 시험·공모전</span></b>
          <button className="linkbtn" onClick={() => setAddOpen((v) => !v)}>
            {addOpen ? "닫기" : "+ 일정 추가"}
          </button>
        </div>
        {addOpen && (
          <form className="dday-form" onSubmit={addDday}>
            <input type="text" placeholder="예: 정보처리기사 실기" value={ddTitle} onChange={(e) => setDdTitle(e.target.value)} />
            <input type="date" value={ddDate} onChange={(e) => setDdDate(e.target.value)} />
            <select value={ddType} onChange={(e) => setDdType(e.target.value)}>
              <option value="EXAM">시험</option>
              <option value="CONTEST">공모전</option>
              <option value="ETC">기타</option>
            </select>
            <button className="btn btn-sm">등록</button>
          </form>
        )}
        <div className="dday-list">
          {ddays.length === 0 ? (
            <span className="muted">등록된 일정이 없어요. 시험·공모전 일정을 추가해 보세요.</span>
          ) : (
            ddays.map((d) => (
              <div key={d.id} className="dday-chip">
                <span className="dday-num">{ddayLabel(d.date)}</span>
                <span className="dday-title">{d.title}</span>
                <span className="dday-date">{d.date}</span>
                <button className="dday-x" onClick={() => delDday(d.id)} aria-label="삭제">×</button>
              </div>
            ))
          )}
        </div>
      </section>

      <p className="muted" style={{ margin: "6px 2px 14px" }}>
        {me.nickname}님, 오늘도 목표를 향해 — 딱 맞는 모임과 취업 정보를 모았어요.
      </p>

      {/* 2단 레이아웃: 좌(모임 피드) / 우상(AI 취업소식) · 우하(내 그룹·채팅방) */}
      <div className="home-grid">
        <section className="area-feed">
          <h2 className="section-title" style={{ marginTop: 0 }}>✨ 추천 모임</h2>
          {!loaded ? (
            <div className="empty">추천을 계산하는 중…</div>
          ) : rec.length === 0 ? (
            <div className="empty">추천할 모임이 없어요. 탐색을 둘러보세요.</div>
          ) : (
            <>
              <div className="feed-cards">
                {rec.slice(0, recLimit).map((item) => (
                  <GroupCard key={item.group.id} group={item.group} reasons={item.reasons} />
                ))}
              </div>
              {rec.length > recLimit && (
                <button
                  className="btn btn-outline btn-block"
                  style={{ marginTop: 12 }}
                  onClick={() => setRecLimit((n) => n + 6)}
                >
                  더보기 ({recLimit}/{rec.length})
                </button>
              )}
            </>
          )}
        </section>

        <div className="area-right">
        <aside className="area-news card">
          <div className="panel-head">
            <h3 className="panel-title">🧠 AI 취업 소식</h3>
            <div className="panel-actions">
              <button
                className="icon-btn"
                onClick={() => loadNews(activeSearch || undefined, true)}
                disabled={newsLoading}
                title="새로고침 (새 정보 가져오기)"
                aria-label="새로고침"
              >
                🔄
              </button>
            </div>
          </div>
          <form className="news-search" onSubmit={submitSearch}>
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="관심 키워드 검색 (예: 반도체, 데이터분석)"
            />
            <button className="btn btn-sm" disabled={newsLoading}>검색</button>
          </form>
          {activeSearch && (
            <div className="search-active">
              🔎 ‘{activeSearch}’ 검색 결과
              <button className="linkbtn" onClick={clearSearch}>전체 보기</button>
            </div>
          )}
          {newsLoading ? (
            <div className="muted">소식을 분석하는 중…</div>
          ) : news.length === 0 ? (
            <div className="muted">표시할 소식이 없어요.</div>
          ) : (
            <>
              {newsTags.length > 1 && (
                <div className="news-tabs">
                  <button
                    className={tagFilter === "" ? "news-tab on" : "news-tab"}
                    onClick={() => { setTagFilter(""); setNewsPage(0); }}
                  >
                    전체 {news.length}
                  </button>
                  {newsTags.map((t) => (
                    <button
                      key={t}
                      className={tagFilter === t ? "news-tab on" : "news-tab"}
                      onClick={() => { setTagFilter(t); setNewsPage(0); }}
                    >
                      {t} {news.filter((n) => n.tag === t).length}
                    </button>
                  ))}
                </div>
              )}
              {filteredNews.length === 0 ? (
                <div className="muted">‘{tagFilter}’ 분류의 소식이 없어요.</div>
              ) : (
                <ul className="news-list">
                  {filteredNews.slice(newsPage * 3, newsPage * 3 + 3).map((n) => (
                    <li key={n.id} className="news-item">
                      <div className="news-top">
                        <span className="news-tag">{n.tag}</span>
                        {n.matched && <span className="news-fit">🔥 맞춤</span>}
                      </div>
                      {n.url ? (
                        <a className="news-title news-link" href={n.url} target="_blank" rel="noreferrer">
                          {n.title} ↗
                        </a>
                      ) : (
                        <div className="news-title">{n.title}</div>
                      )}
                      <div className="news-sum">{n.summary}</div>
                      <div className="news-src">출처: {n.source}</div>
                    </li>
                  ))}
                </ul>
              )}
              {filteredNews.length > 3 && (
                <div className="news-pager">
                  <button
                    className="pager-btn"
                    onClick={() => setNewsPage((p) => Math.max(0, p - 1))}
                    disabled={newsPage === 0}
                    aria-label="이전 소식"
                  >
                    ‹
                  </button>
                  <span className="pager-info">{newsPage + 1} / {newsTotalPages}</span>
                  <button
                    className="pager-btn"
                    onClick={() => setNewsPage((p) => Math.min(newsTotalPages - 1, p + 1))}
                    disabled={newsPage >= newsTotalPages - 1}
                    aria-label="다음 소식"
                  >
                    ›
                  </button>
                </div>
              )}
            </>
          )}
        </aside>

        <aside className="area-mine card">
          <h3 className="panel-title">👥 내 그룹</h3>
          {mine.length === 0 ? (
            <div className="muted">아직 참여한 그룹이 없어요.<br />왼쪽 추천 모임에서 참여해 보세요.</div>
          ) : (
            <ul className="mine-list">
              {mine.map((g) => (
                <li key={g.id} className="mine-item">
                  <Link href={`/groups/${g.id}`} className="mine-link">
                    <div className="mine-title">{g.role === "OWNER" ? "👑 " : ""}{g.title}</div>
                    <div className="mine-meta">{categoryName(g.categoryCode)} · 👥 {g.memberCount}/{g.capacity}명</div>
                  </Link>
                  <Link href={`/groups/${g.id}`} className="btn btn-sm btn-ghost">입장</Link>
                </li>
              ))}
            </ul>
          )}
        </aside>
        </div>
      </div>
    </div>
  );
}
