"use client";
import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useMe } from "../_client/useMe";
import { api } from "../_client/api";
import TagPicker from "../components/TagPicker";
import { CATEGORIES, REGIONS, GROUP_TYPES } from "@/lib/catalog";

export default function CreatePage() {
  const { me, loading } = useMe();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [type, setType] = useState("STUDY");
  const [categoryCode, setCategoryCode] = useState("CERT");
  const [tags, setTags] = useState<string[]>([]);
  const [requiredTags, setRequiredTags] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [regionId, setRegionId] = useState("");
  const [isOnline, setIsOnline] = useState(false);
  const [capacity, setCapacity] = useState(6);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const catTags = useMemo(
    () => CATEGORIES.find((c) => c.code === categoryCode)?.tags ?? [],
    [categoryCode]
  );

  function onTagsChange(v: string[]) {
    setTags(v);
    setRequiredTags((prev) => prev.filter((t) => v.includes(t))); // 제거된 태그는 모집요건에서도 제거
  }
  function toggleRequired(v: string) {
    setRequiredTags((prev) => (prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("모임 제목을 입력하세요.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const d = await api<{ group: { id: string } }>("/api/groups", "POST", {
        title, type, categoryCode, tags,
        requiredTags: requiredTags.filter((t) => tags.includes(t)),
        description, regionId: isOnline ? "" : regionId, isOnline, capacity,
      });
      router.push(`/groups/${d.group.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "개설 실패");
      setSubmitting(false);
    }
  }

  if (loading || !me) return <div className="empty">불러오는 중…</div>;

  return (
    <div>
      <h1 className="page-title">모임 개설</h1>
      <p className="muted">포괄적 카테고리보다 <b>뾰족한 목표</b>를 제목에 드러내면 더 잘 매칭돼요.</p>
      {error && <div className="error">{error}</div>}

      <form onSubmit={submit} className="card">
        <div className="field">
          <label>제목 <span className="hint">예: &quot;정보처리기사+JLPT N3 캘린더 공유 스터디&quot;</span></label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>

        <div className="row">
          <div className="field">
            <label>유형</label>
            <select value={type} onChange={(e) => setType(e.target.value)}>
              {GROUP_TYPES.map((t) => (
                <option key={t.code} value={t.code}>{t.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>분야</label>
            <select
              value={categoryCode}
              onChange={(e) => {
                setCategoryCode(e.target.value);
                setTags([]);
                setRequiredTags([]);
              }}
            >
              {CATEGORIES.map((c) => (
                <option key={c.code} value={c.code}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <label>태그 <span className="hint">(목표를 구체화하는 키워드 — 직접 추가 가능)</span></label>
          <TagPicker suggestions={catTags} value={tags} onChange={onTagsChange} placeholder="원하는 태그 입력 후 Enter (예: 정처기, 토스 IH)" />
        </div>

        {tags.length > 0 && (
          <div className="field">
            <label>모집 요건(필요 스펙) <span className="hint">— 이 조건에 맞는 사람에게 &quot;먼저 연락&quot;을 보낼 수 있어요</span></label>
            <div className="choices">
              {tags.map((t) => (
                <button type="button" key={t} className={requiredTags.includes(t) ? "choice on" : "choice"} onClick={() => toggleRequired(t)}>
                  #{t}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="field">
          <label>소개</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="모임 목표·일정·진행 방식을 적어주세요." />
        </div>

        <div className="row">
          <div className="field">
            <label className="checkbox">
              <input type="checkbox" checked={isOnline} onChange={(e) => setIsOnline(e.target.checked)} />
              온라인 모임
            </label>
          </div>
          <div className="field">
            <label>정원</label>
            <input type="number" min={2} max={50} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} />
          </div>
        </div>

        {!isOnline && (
          <div className="field">
            <label>활동 지역(세종시)</label>
            <select value={regionId} onChange={(e) => setRegionId(e.target.value)}>
              <option value="">지역 무관</option>
              {REGIONS.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
        )}

        <button className="btn btn-block" disabled={submitting}>
          {submitting ? "개설 중…" : "모임 개설하기"}
        </button>
      </form>
    </div>
  );
}
