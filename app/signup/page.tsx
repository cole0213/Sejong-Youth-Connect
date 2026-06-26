"use client";
import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "../_client/api";
import TagPicker from "../components/TagPicker";
import { CATEGORIES, REGIONS } from "@/lib/catalog";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [gender, setGender] = useState("UNDISCLOSED");
  const [birthDate, setBirthDate] = useState("");
  const [phone, setPhone] = useState("");
  const [purposeCodes, setPurposeCodes] = useState<string[]>([]);
  const [interestTags, setInterestTags] = useState<string[]>([]);
  const [regionId, setRegionId] = useState("");
  const [locationShareOn, setLocationShareOn] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    for (const c of CATEGORIES) if (purposeCodes.includes(c.code)) c.tags.forEach((t) => set.add(t));
    return Array.from(set);
  }, [purposeCodes]);

  function toggle(list: string[], setList: (v: string[]) => void, value: string) {
    setList(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api("/api/auth/signup", "POST", {
        email, password, nickname, gender, birthDate, phone,
        purposeCodes, interestTags,
        regionId, locationShareOn,
      });
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "가입 실패");
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <h1 className="page-title">회원가입</h1>
      <p className="muted">가입은 만 19세 이상만 가능합니다.</p>
      {error && <div className="error">{error}</div>}
      <form onSubmit={submit} className="card">
        <div className="field">
          <label>이메일 <span className="hint">(.ac.kr이면 대학생 뱃지 자동 부여)</span></label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="field">
          <label>비밀번호 <span className="hint">(8자 이상)</span></label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <div className="row">
          <div className="field">
            <label>닉네임</label>
            <input type="text" value={nickname} onChange={(e) => setNickname(e.target.value)} required />
          </div>
          <div className="field">
            <label>성별</label>
            <select value={gender} onChange={(e) => setGender(e.target.value)}>
              <option value="UNDISCLOSED">선택 안 함</option>
              <option value="MALE">남성</option>
              <option value="FEMALE">여성</option>
              <option value="OTHER">기타</option>
            </select>
          </div>
        </div>
        <div className="row">
          <div className="field">
            <label>생년월일</label>
            <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} required />
          </div>
          <div className="field">
            <label>전화번호 <span className="hint">(선택)</span></label>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="010-0000-0000" />
          </div>
        </div>

        <div className="field">
          <label>앱 사용 목적 <span className="hint">(관심 분야, 복수 선택)</span></label>
          <div className="choices">
            {CATEGORIES.map((c) => (
              <button type="button" key={c.code}
                className={purposeCodes.includes(c.code) ? "choice on" : "choice"}
                onClick={() => toggle(purposeCodes, setPurposeCodes, c.code)}>
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {purposeCodes.length > 0 && (
          <div className="field">
            <label>세부 관심 태그 <span className="hint">(선택 · 직접 추가 가능)</span></label>
            <TagPicker suggestions={availableTags} value={interestTags} onChange={setInterestTags} />
          </div>
        )}

        <div className="row">
          <div className="field">
            <label>거주 지역 <span className="hint">(세종시)</span></label>
            <select value={regionId} onChange={(e) => setRegionId(e.target.value)}>
              <option value="">선택 안 함</option>
              {REGIONS.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
          <div className="field" style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <label className="checkbox">
              <input type="checkbox" checked={locationShareOn} onChange={(e) => setLocationShareOn(e.target.checked)} />
              거주 지역 공개(on/off)
            </label>
            <span className="hint">끄면 지역이 매칭/검색에 노출되지 않습니다.</span>
          </div>
        </div>

        <button className="btn btn-block" disabled={loading}>
          {loading ? "가입 중…" : "가입하기"}
        </button>
      </form>
      <p className="center muted">
        이미 계정이 있으신가요?{" "}
        <Link href="/login" style={{ color: "var(--primary)", fontWeight: 700 }}>로그인</Link>
      </p>
    </div>
  );
}
