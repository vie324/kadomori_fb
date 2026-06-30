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
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
