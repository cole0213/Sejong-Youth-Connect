"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<{ nickname: string } | null>(null);
  const [unread, setUnread] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const r = await fetch("/api/me");
        if (!active) return;
        if (r.ok) {
          const d = await r.json();
          setMe(d.user);
          const n = await fetch("/api/notifications");
          if (n.ok) {
            const nd = await n.json();
            if (active) setUnread(nd.unread || 0);
          }
        } else {
          setMe(null);
        }
      } catch {
        /* noop */
      }
      if (active) setReady(true);
    })();
    return () => {
      active = false;
    };
  }, [pathname]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setMe(null);
    router.push("/login");
    router.refresh();
  }

  const tabs = [
    { href: "/", label: "홈", icon: "🏠" },
    { href: "/explore", label: "탐색", icon: "🔍" },
    { href: "/create", label: "개설", icon: "➕" },
    { href: "/notifications", label: "알림", icon: "🔔", badge: unread },
    { href: "/me", label: "My", icon: "👤" },
  ];

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <>
      <header className="topnav">
        <Link href="/" className="brand">
          <span className="brand-mark">SYC</span>
          <span className="brand-text">세종 청년 커넥트</span>
        </Link>

        <nav className="topnav-links desktop-only">
          {me &&
            tabs
              .filter((t) => t.href !== "/notifications")
              .map((t) => (
                <Link key={t.href} href={t.href} className={isActive(t.href) ? "active" : ""}>
                  {t.label}
                </Link>
              ))}
        </nav>

        <div className="topnav-right">
          {ready && me ? (
            <>
              <Link href="/notifications" className="bell" aria-label="알림">
                🔔{unread > 0 && <span className="badge">{unread}</span>}
              </Link>
              <Link href="/me" className="desktop-only nick">
                {me.nickname}
              </Link>
              <button className="linkbtn" onClick={logout}>
                로그아웃
              </button>
            </>
          ) : ready ? (
            <>
              <Link href="/login" className="linkbtn">
                로그인
              </Link>
              <Link href="/signup" className="btn btn-sm">
                회원가입
              </Link>
            </>
          ) : null}
        </div>
      </header>

      {me && (
        <nav className="tabbar mobile-only" aria-label="주요 메뉴">
          {tabs.map((t) => (
            <Link key={t.href} href={t.href} className={isActive(t.href) ? "tab active" : "tab"}>
              <span className="tab-icon">
                {t.icon}
                {t.badge ? <span className="badge dot">{t.badge}</span> : null}
              </span>
              <span className="tab-label">{t.label}</span>
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
