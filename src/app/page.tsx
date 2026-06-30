import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) redirect("/dashboard");

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden p-8">
      {/* 背景の装飾的グロー */}
      <div className="pointer-events-none absolute -top-40 right-0 h-96 w-96 rounded-full bg-gold-300/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 left-0 h-96 w-96 rounded-full bg-gold-600/10 blur-3xl" />

      <div className="relative max-w-2xl animate-fade-in-up text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-gold-300/50 bg-white/60 px-4 py-1.5 text-xs font-medium tracking-wide text-gold-700 backdrop-blur">
          <span className="text-gold-500">❦</span> 高単価サロンのためのスタッフ育成プラットフォーム
        </div>
        <h1 className="font-serif text-4xl font-bold leading-tight text-charcoal-900 md:text-5xl">
          鍼灸整体院
          <br />
          <span className="bg-gold-gradient bg-clip-text text-transparent">
            トーク・カウンセリング評価
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-charcoal-700/80">
          録音をアップロードするだけで自動文字起こし。AIが一次フィードバックを行い、
          管理者が最終評価を加えてスタッフを育成します。評価軸は店舗ごとに自由にカスタマイズ可能。
        </p>
        <div className="mt-10 flex justify-center gap-4">
          <Link href="/login" className="btn-primary px-6 py-2.5 text-base">
            ログイン
          </Link>
          <Link href="/signup" className="btn-secondary px-6 py-2.5 text-base">
            店舗を新規登録
          </Link>
        </div>

        <div className="mx-auto mt-16 grid max-w-xl grid-cols-3 gap-4 text-left">
          {[
            { t: "自動文字起こし", d: "録音から即座にテキスト化" },
            { t: "AI一次評価", d: "項目ごとに具体的な助言" },
            { t: "成長の記録", d: "スコア推移を可視化" },
          ].map((f, i) => (
            <div
              key={f.t}
              style={{ animationDelay: `${200 + i * 120}ms` }}
              className="card card-hover animate-fade-in-up"
            >
              <div className="mb-1 text-sm font-semibold text-gold-700">
                {f.t}
              </div>
              <div className="text-xs text-charcoal-700/70">{f.d}</div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
