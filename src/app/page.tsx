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
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 p-8">
      <div className="max-w-xl text-center">
        <h1 className="text-3xl font-bold text-slate-900">
          鍼灸整体院 トーク・カウンセリング評価システム
        </h1>
        <p className="mt-4 text-slate-600">
          録音をアップロード → 自動文字起こし → AIが一次フィードバック →
          管理者が最終評価。店舗ごとにカスタマイズ可能な評価軸でスタッフを育成します。
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <Link href="/login" className="btn-primary">
            ログイン
          </Link>
          <Link href="/signup" className="btn-secondary">
            新規登録
          </Link>
        </div>
      </div>
    </main>
  );
}
