"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useMe } from "../_client/useMe";
import { api } from "../_client/api";
import TagPicker from "../components/TagPicker";
import { CATEGORIES, REGIONS, categoryName, regionName } from "@/lib/catalog";

interface Spec {
  id: string;
  categoryCode: string;
  tags: string[];
  regionId?: string;
  note?: string;
  receiveOn: boolean;
}

export default function MePage() {
  const { me, loading } = useMe();
  const router = useRouter();
  const [badges, setBadges] = useState<string[]>([]);
  const [specs, setSpecs] = useState<Spec[]>([]);
  const [msg, setMsg] = useState("");
  const [cat, setCat] = useState("DEV");
  const [tags, setTags] = useState<string[]>([]);
  const [regionId, setRegionId] = useState("");
  const [note, setNote] = useState("");

  const catTags = useMemo(() => CATEGORIES.find((c) => c.code === cat)?.tags ?? [], [cat]);

  async function loadSpecs() {
    const d = await fetch("/api/me/specs").then((r) => r.json());
    setSpecs(d.specs || []);
  }
  useEffect(() => {
    if (me) {
      setBadges(me.badges || []);
      loadSpecs();
    }
  }, [me]);

  async function verifySchool() {
    setMsg("");
    try {
      const d = await api<{ user: { badges: string[] } }>("/api/me/verify-school", "POST");
      setBadges(d.user.badges);
      setMsg("대학생 인증이 완료되었습니다 🎓");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "인증 실패");
    }
  }
  async function addSpec(e: FormEvent) {
    e.preventDefault();
    await api("/api/me/specs", "POST", { categoryCode: cat, tags, regionId, note, receiveOn: true });
    setTags([]);
    setNote("");
    loadSpecs();
  }
  async function delSpec(id: string) {
    await api("/api/me/specs?id=" + id, "DELETE");
    loadSpecs();
  }
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  if (loading || !me) return <div className="empty">불러오는 중…</div>;
  const isSchoolEmail = me.email.toLowerCase().endsWith(".ac.kr");

  return (
    <div>
      <h1 className="page-title">마이페이지</h1>

      <div className="card">
        <h3 style={{ marginBottom: 4 }}>
          {me.nickname} <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}>· 만 {me.age}세</span>
        </h3>
        <div className="muted" style={{ fontSize: 13 }}>{me.email}</div>
        <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
          {badges.includes("SCHOOL") && <span className="vbadge">🎓 대학생 인증</span>}
          {me.regionId && me.locationShareOn && <span className="vbadge">📍 {regionName(me.regionId)}</span>}
          {badges.length === 0 && !me.locationShareOn && <span className="muted" style={{ fontSize: 13 }}>아직 인증 뱃지가 없어요.</span>}
        </div>
        {me.purposeCodes.length > 0 && (
          <div style={{ marginTop: 10 }} className="tags">
            {me.purposeCodes.map((c) => (
              <span key={c} className="tag">{categoryName(c)}</span>
            ))}
          </div>
        )}
        {!badges.includes("SCHOOL") && isSchoolEmail && (
          <button className="btn btn-ghost btn-sm" style={{ marginTop: 10 }} onClick={verifySchool}>
            🎓 대학생 인증하기
          </button>
        )}
        {msg && <div className="notice" style={{ marginTop: 10 }}>{msg}</div>}
      </div>

      <h2 className="section-title">필요 스펙 (받고 싶은 제안)</h2>
      <p className="muted" style={{ fontSize: 13, marginTop: -4 }}>
        등록해두면 조건에 맞는 모임의 빈자리에서 <b>먼저 연락</b>이 옵니다.
      </p>
      {specs.length === 0 ? (
        <div className="empty">아직 등록한 필요 스펙이 없어요.</div>
      ) : (
        specs.map((s) => (
          <div key={s.id} className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <b>{categoryName(s.categoryCode)}</b>
              <button className="linkbtn" onClick={() => delSpec(s.id)}>삭제</button>
            </div>
            {s.tags.length > 0 && (
              <div className="tags" style={{ marginTop: 6 }}>
                {s.tags.map((t) => (
                  <span key={t} className="tag">#{t}</span>
                ))}
              </div>
            )}
            <div className="muted" style={{ fontSize: 13 }}>
              {regionName(s.regionId)}{s.note ? ` · ${s.note}` : ""}
            </div>
          </div>
        ))
      )}

      <form onSubmit={addSpec} className="card" style={{ marginTop: 12 }}>
        <h3>필요 스펙 추가</h3>
        <div className="row">
          <div className="field">
            <label>분야</label>
            <select value={cat} onChange={(e) => { setCat(e.target.value); setTags([]); }}>
              {CATEGORIES.map((c) => (
                <option key={c.code} value={c.code}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>지역</label>
            <select value={regionId} onChange={(e) => setRegionId(e.target.value)}>
              <option value="">지역 무관</option>
              {REGIONS.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="field">
          <label>관심 태그 <span className="hint">(직접 추가 가능)</span></label>
          <TagPicker suggestions={catTags} value={tags} onChange={setTags} />
        </div>
        <div className="field">
          <label>메모 <span className="hint">(선택)</span></label>
          <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="예: 평일 저녁 가능" />
        </div>
        <button className="btn">필요 스펙 등록</button>
      </form>

      <div className="divider" />
      <button className="btn btn-outline btn-block" onClick={logout}>로그아웃</button>
    </div>
  );
}
