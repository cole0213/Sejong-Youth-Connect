import type { Metadata, Viewport } from "next";
import "./globals.css";
import Nav from "./components/Nav";
import ChatWidget from "./components/ChatWidget";

export const metadata: Metadata = {
  title: "세종 청년 커넥트",
  description: "세종시 청년을 위한 목적형 마이크로 매칭 네트워킹 플랫폼",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2f6df6",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <Nav />
        <main className="container">{children}</main>
        <div className="tabbar-spacer" aria-hidden />
        <ChatWidget />
      </body>
    </html>
  );
}
