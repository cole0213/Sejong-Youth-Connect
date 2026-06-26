"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useMe } from "../_client/useMe";
import GroupCard from "../components/GroupCard";
import { CATEGORIES, REGIONS } from "@/lib/catalog";

export default function Explore() {
  const { me, loading } = useMe();
  const [category, setCategory] = useState("");
  const [region, setRegion] = useState("");
  const [q, setQ] = useState("");
  const [groups, setGroups] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);

  async function load() {
    setSearching(true);
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (region) params.set("region", region);
    if (q.trim()) params.set("q", q.trim());
    try {
      const r = await fetch("/api/groups?" + params.toString());
      const d = await r.json();
      setGroups(d.groups || []);
    } finally {
      setSearching(false);
    }
  }

  // 필터(카테고리/지역) 변경 시 즉시 재조회. 키워드는 폼 제출로.
  useEffect(() => {
    if (me) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me, category, region]);

  function onSearch(e: FormEvent) {
    e.preventDefault();
    load();
  }

  if (loading || !me) return <div className="empty">불러오는 중…</div>;

  return (
    <div>
      <h1 className="page-title">탐색</h1>
      <p className="muted">지역·분야·키워드로 뾰족한 목적형 모임을 찾아보세요.</p>

      <form onSubmit={onSearch} className="card" style={{ marginTop: 12 }}>
        <div className="row">
          <div className="field" style={{ marginBottom: 8 }}>
            <label>분야</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">전체</option>
              {CATEGORIES.map((c) => (
                <option key={c.code} value={c.code}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="field" style={{ marginBottom: 8 }}>
            <label>지역</label>
            <select value={region} onChange={(e) => setRegion(e.target.value)}>
              <option value="">전체</option>
              {REGIONS.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="inline-form" style={{ marginTop: 0 }}>
          <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="예: 정보처리기사, 해커톤, 영어회화" />
          <button className="btn" disabled={searching}>{searching ? "검색 중…" : "검색"}</button>
        </div>
      </form>

      <h2 className="section-title">{groups.length}개 모임</h2>
      {groups.length === 0 ? (
        <div className="empty">조건에 맞는 모임이 없어요. 필터를 넓혀보거나 직접 개설해 보세요.</div>
      ) : (
        groups.map((g) => <GroupCard key={g.id} group={g} />)
      )}
    </div>
  );
}
