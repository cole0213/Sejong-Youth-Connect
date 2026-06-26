"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";

interface Group {
  id: string;
  title: string;
  memberCount: number;
  capacity: number;
}
interface Msg {
  id: string;
  userId: string;
  body: string;
  createdAt: string;
  nickname: string;
  unread: number;
}

function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" });
}

export default function ChatWidget() {
  const [me, setMe] = useState<{ id: string; nickname: string } | null>(null);
  const [open, setOpen] = useState(false);
  const [groups, setGroups] = useState<Group[]>([]);
  const [active, setActive] = useState<Group | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setMe(d?.user ?? null))
      .catch(() => {});
  }, []);

  // 채팅방(=내 그룹) 목록 로드
  useEffect(() => {
    if (!open || !me) return;
    fetch("/api/me/groups")
      .then((r) => r.json())
      .then((d) => setGroups(d.groups || []))
      .catch(() => {});
  }, [open, me]);

  // 활성 방 메시지 로드 + 4초 폴링
  useEffect(() => {
    if (!active) return;
    let stop = false;
    const load = () =>
      fetch(`/api/groups/${active.id}/messages`)
        .then((r) => r.json())
        .then((d) => {
          if (!stop) setMsgs(d.messages || []);
        })
        .catch(() => {});
    load();
    const t = setInterval(load, 4000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [active]);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [msgs, active]);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!active || !text.trim()) return;
    const body = text.trim();
    setText("");
    try {
      const r = await fetch(`/api/groups/${active.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const d = await r.json();
      if (r.ok && d.message) setMsgs((m) => [...m, d.message]);
      else if (d?.error) alert(d.error);
    } catch {
      /* noop */
    }
  }

  if (!me) return null;

  return (
    <>
      {!open && (
        <button className="chat-fab" onClick={() => setOpen(true)} aria-label="채팅 열기" title="채팅">
          💬
        </button>
      )}
      {open && (
        <div className="chat-panel" role="dialog" aria-label="채팅">
          <div className="chat-head">
            {active ? (
              <button className="chat-back" onClick={() => setActive(null)} aria-label="뒤로">
                ‹
              </button>
            ) : (
              <span className="chat-ic">💬</span>
            )}
            <strong className="chat-title">{active ? active.title : "내 채팅방"}</strong>
            <button
              className="chat-x"
              onClick={() => {
                setOpen(false);
                setActive(null);
              }}
              aria-label="닫기"
            >
              ×
            </button>
          </div>

          {!active ? (
            <div className="chat-rooms" ref={bodyRef}>
              {groups.length === 0 ? (
                <div className="chat-empty">
                  참여 중인 그룹이 없어요.
                  <br />
                  그룹에 참여하면 채팅방이 생겨요.
                </div>
              ) : (
                groups.map((g) => (
                  <button key={g.id} className="chat-room" onClick={() => setActive(g)}>
                    <span className="chat-room-ic">💬</span>
                    <span className="chat-room-meta">
                      <span className="chat-room-title">{g.title}</span>
                      <span className="chat-room-sub">멤버 {g.memberCount}명</span>
                    </span>
                  </button>
                ))
              )}
            </div>
          ) : (
            <>
              <div className="chat-msgs" ref={bodyRef}>
                {msgs.length === 0 ? (
                  <div className="chat-empty">첫 메시지를 남겨보세요.</div>
                ) : (
                  msgs.map((m) => {
                    const mine = m.userId === me.id;
                    return (
                      <div key={m.id} className={mine ? "cmsg mine" : "cmsg"}>
                        {!mine && <div className="cmsg-who">{m.nickname}</div>}
                        <div className="cmsg-row">
                          <div className="cmsg-bubble">{m.body}</div>
                          <div className="cmsg-meta">
                            {m.unread > 0 && <span className="cmsg-unread">{m.unread}</span>}
                            <span className="cmsg-time">{fmtTime(m.createdAt)}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <form className="chat-input" onSubmit={send}>
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="메시지 입력…"
                />
                <button className="btn btn-sm">전송</button>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
}
