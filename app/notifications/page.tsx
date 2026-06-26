"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useMe } from "../_client/useMe";
import { api } from "../_client/api";

interface Noti {
  id: string;
  text: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export default function NotificationsPage() {
  const { me, loading } = useMe();
  const [items, setItems] = useState<Noti[]>([]);
  const [loaded, setLoaded] = useState(false);

  async function load() {
    const d = await fetch("/api/notifications").then((r) => r.json());
    setItems(d.notifications || []);
    setLoaded(true);
  }
  useEffect(() => {
    if (me) load();
  }, [me]);

  async function markAll() {
    await api("/api/notifications", "POST", {});
    load();
  }
  async function open(n: Noti) {
    if (!n.read) {
      await api("/api/notifications", "POST", { id: n.id });
    }
  }

  if (loading || !me) return <div className="empty">불러오는 중…</div>;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <h1 className="page-title">알림</h1>
        {items.some((n) => !n.read) && (
          <button className="linkbtn" onClick={markAll}>모두 읽음</button>
        )}
      </div>

      {!loaded ? (
        <div className="empty">불러오는 중…</div>
      ) : items.length === 0 ? (
        <div className="empty">새 알림이 없어요.</div>
      ) : (
        items.map((n) => (
          <Link
            key={n.id}
            href={n.link || "#"}
            className={n.read ? "list-item" : "list-item unread"}
            onClick={() => open(n)}
          >
            <div style={{ flex: 1 }}>
              <div>{n.text}</div>
              <div className="when">{new Date(n.createdAt).toLocaleString("ko-KR")}</div>
            </div>
          </Link>
        ))
      )}
    </div>
  );
}
