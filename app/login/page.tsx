"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "../_client/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("dohyun@korea.ac.kr");
  const [password, setPassword] = useState("test1234");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api("/api/auth/login", "POST", { email, password });
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "로그인 실패");
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <h1 className="page-title">로그인</h1>
      <p className="muted">세종 청년 커넥트에 오신 걸 환영합니다.</p>
      {error && <div className="error">{error}</div>}
      <form onSubmit={submit} className="card stack">
        <div className="field">
          <label>이메일</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="field">
          <label>비밀번호</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <button className="btn btn-block" disabled={loading}>
          {loading ? "로그인 중…" : "로그인"}
        </button>
      </form>
      <div className="notice" style={{ marginTop: 12 }}>
        데모 계정: <b>dohyun@korea.ac.kr</b>(대학생 뱃지) · seoyeon@example.com · junyoung@example.com
        <br />— 비밀번호 모두 <b>test1234</b>
      </div>
      <p className="center muted">
        계정이 없으신가요?{" "}
        <Link href="/signup" style={{ color: "var(--primary)", fontWeight: 700 }}>
          회원가입
        </Link>
      </p>
    </div>
  );
}
