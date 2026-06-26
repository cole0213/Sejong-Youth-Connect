"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { useMe } from "../../_client/useMe";
import { api } from "../../_client/api";
import { categoryName, regionName, groupTypeName } from "@/lib/catalog";

export default function GroupDetail() {
  const params = useParams();
  const id = String(params.id);
  const { me, loading } = useMe();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  const [text, setText] = useState("");
  const [candidates, setCandidates] = useState<any[] | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch(`/api/groups/${id}`);
    if (!r.ok) {
      setErr("모임을 찾을 수 없습니다.");
      return;
    }
    setData(await r.json());
  }, [id]);

  useEffect(() => {
    if (me) load();
  }, [me, load]);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      alert(e instanceof Error ? e.message : "처리 실패");
    } finally {
      setBusy(false);
    }
  }

  const apply = () => run(async () => { await api(`/api/groups/${id}/apply`, "POST", {}); await load(); });
  const decide = (applicationId: string, action: string) =>
    run(async () => { await api(`/api/groups/${id}/applications`, "POST", { applicationId, action }); await load(); });
  const respondInvite = (action: string) =>
    run(async () => { await api(`/api/invites/${data.myInvite.id}`, "POST", { action }); await load(); });
  const loadCandidates = () =>
    run(async () => { const d = await fetch(`/api/groups/${id}/candidates`).then((r) => r.json()); setCandidates(d.candidates || []); });
  const invite = (userId: string) =>
    run(async () => { await api(`/api/groups/${id}/invite`, "POST", { userId }); await loadCandidates(); await load(); });

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    await run(async () => { await api(`/api/groups/${id}/posts`, "POST", { body: text }); setText(""); await load(); });
  }

  if (loading || !me) return <div className="empty">불러오는 중…</div>;
  if (err) return <div className="empty">{err}</div>;
  if (!data) return <div className="empty">불러오는 중…</div>;

  const g = data.group;
  const full = g.memberCount >= g.capacity;
  const pendingApps = data.applications.filter((a: any) => a.status === "PENDING");

  return (
    <div>
      <div className="card">
        <div className="group-card-top">
          <span className="chip">{categoryName(g.categoryCode)}</span>
          <span className="chip chip-ghost">{groupTypeName(g.type)}</span>
          <span className="chip chip-ghost">{g.isOnline ? "💻 온라인" : `📍 ${regionName(g.regionId)}`}</span>
        </div>
        <h1 className="page-title" style={{ fontSize: 20 }}>{g.title}</h1>
        {g.tags?.length > 0 && (
          <div className="tags">
            {g.tags.map((t: string) => (<span key={t} className="tag">#{t}</span>))}
          </div>
        )}
        {g.description && <p style={{ whiteSpace: "pre-wrap" }}>{g.description}</p>}
        <div className="group-meta">
          <span>👥 {g.memberCount}/{g.capacity}명</span>
          <span>· 개설 {g.ownerNickname}님</span>
          <span className={`status ${g.recruitStatus === "OPEN" ? "open" : g.recruitStatus === "FULL" ? "full" : "closed"}`}>
            {g.recruitStatus === "OPEN" ? "모집중" : g.recruitStatus === "FULL" ? "정원마감" : "마감"}
          </span>
        </div>
        {g.requiredTags?.length > 0 && (
          <div className="reasons" style={{ marginTop: 10 }}>
            모집 요건: {g.requiredTags.map((t: string) => `#${t}`).join(" ")}
          </div>
        )}
      </div>

      {/* 역제안 초대 수신 */}
      {data.myInvite && (
        <div className="card" style={{ borderColor: "var(--primary)", background: "var(--primary-soft)" }}>
          <h3>💌 이 모임에서 먼저 연락이 왔어요!</h3>
          <p className="muted" style={{ fontSize: 13 }}>회원님의 필요 스펙과 맞아 개설자가 초대했습니다.</p>
          <div className="btn-row">
            <button className="btn btn-success" disabled={busy} onClick={() => respondInvite("accept")}>초대 수락</button>
            <button className="btn btn-outline" disabled={busy} onClick={() => respondInvite("decline")}>거절</button>
          </div>
        </div>
      )}

      {/* 참여 상태 / 액션 */}
      <div className="card">
        {data.isOwner ? (
          <div className="notice" style={{ margin: 0 }}>내가 개설한 모임입니다.</div>
        ) : data.isMember ? (
          <div className="notice" style={{ margin: 0 }}>✅ 참여 중인 모임입니다.</div>
        ) : data.myApplication?.status === "PENDING" ? (
          <button className="btn btn-block" disabled>신청 완료 — 승인 대기 중</button>
        ) : data.myApplication?.status === "REJECTED" ? (
          <button className="btn btn-block" disabled>신청이 반려되었습니다</button>
        ) : g.recruitStatus !== "OPEN" || full ? (
          <button className="btn btn-block" disabled>모집이 마감되었습니다</button>
        ) : (
          <button className="btn btn-block" disabled={busy} onClick={apply}>참여 신청하기</button>
        )}
      </div>

      {/* 개설자: 신청자 관리 */}
      {data.isOwner && (
        <>
          <h2 className="section-title">참여 신청 ({pendingApps.length})</h2>
          {pendingApps.length === 0 ? (
            <div className="empty">대기 중인 신청이 없어요.</div>
          ) : (
            <div className="card">
              {pendingApps.map((a: any) => (
                <div key={a.id} className="applicant">
                  <div>
                    <b>{a.applicant?.nickname ?? "?"}</b>
                    {a.message && <div className="muted" style={{ fontSize: 13 }}>{a.message}</div>}
                  </div>
                  <div className="btn-row">
                    <button className="btn btn-sm btn-success" disabled={busy} onClick={() => decide(a.id, "approve")}>승인</button>
                    <button className="btn btn-sm btn-outline" disabled={busy} onClick={() => decide(a.id, "reject")}>반려</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 역매칭: 후보에게 먼저 연락 */}
          <h2 className="section-title">🎯 빈자리에 먼저 연락하기 (역매칭)</h2>
          <p className="muted" style={{ fontSize: 13, marginTop: -4 }}>
            이 모임의 조건에 맞는 &quot;필요 스펙 등록 사용자&quot;를 찾아 먼저 초대할 수 있어요.
          </p>
          {candidates === null ? (
            <button className="btn btn-ghost" disabled={busy} onClick={loadCandidates}>조건 맞는 후보 찾기</button>
          ) : candidates.length === 0 ? (
            <div className="empty">현재 조건에 맞는 후보가 없어요.</div>
          ) : (
            <div className="card">
              {candidates.map((c: any) => (
                <div key={c.user.id} className="applicant">
                  <div>
                    <b>{c.user.nickname}</b>
                    {c.user.badges?.includes("SCHOOL") && <span className="vbadge" style={{ marginLeft: 6 }}>🎓</span>}
                    <div className="tags" style={{ marginTop: 4 }}>
                      {c.spec.tags.map((t: string) => (<span key={t} className="tag">#{t}</span>))}
                    </div>
                    {c.spec.note && <div className="muted" style={{ fontSize: 12 }}>{c.spec.note}</div>}
                  </div>
                  <button className="btn btn-sm" disabled={busy} onClick={() => invite(c.user.id)}>먼저 연락</button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* 멤버: 모임 게시판 */}
      {(data.isMember || data.isOwner) && (
        <>
          <h2 className="section-title">
            모임 게시판{" "}
            <span className="muted" style={{ fontSize: 13, fontWeight: 400 }}>
              · 공지·글 (실시간 대화는 우하단 💬 채팅)
            </span>
          </h2>
          <form onSubmit={send} className="inline-form" style={{ marginTop: 0, marginBottom: 12 }}>
            <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="공지·글을 작성하세요" />
            <button className="btn" disabled={busy}>게시</button>
          </form>
          <div className="board">
            {data.posts.length === 0 ? (
              <div className="muted center" style={{ padding: 16 }}>아직 게시글이 없어요. 첫 공지를 올려보세요.</div>
            ) : (
              data.posts.map((p: any) => (
                <div key={p.id} className="msg">
                  <span className="who">{p.nickname}</span>
                  <span className="when">{new Date(p.createdAt).toLocaleString("ko-KR")}</span>
                  <div>{p.body}</div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* 멤버 목록 */}
      <h2 className="section-title">멤버 ({data.members.length})</h2>
      <div className="card">
        {data.members.map((m: any, i: number) => (
          <span key={i} className="tag" style={{ marginRight: 6 }}>
            {m.role === "OWNER" ? "👑 " : ""}{m.user?.nickname ?? "?"}
          </span>
        ))}
      </div>
    </div>
  );
}
