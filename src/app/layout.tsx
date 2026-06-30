import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "トーク・カウンセリング評価システム",
  description:
    "鍼灸整体院のカウンセリング・トークをAI一次評価＋管理者最終評価で育成するSaaS",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <head>
        {/* 日本語フォント（明朝＝高級感のある見出し / ゴシック＝本文） */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&family=Noto+Serif+JP:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
