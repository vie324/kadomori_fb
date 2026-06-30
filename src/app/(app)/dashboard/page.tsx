import Link from "next/link";
import { requireUser, isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const user = await requireUser();
  const supabase = createClient();
  const admin = isAdmin(user.role);

  // RLS により自動でテナント・ロールに応じた範囲に絞られる
  const [{ count: recordingCount }, { count: approvedCount }, { count: pendingReview }] =
    await Promise.all([
      supabase.from("recordings").select("*", { count: "exact", head: true }),
      supabase
        .from("evaluations")
        .select("*", { count: "exact", head: true })
        .eq("status", "approved"),
      supabase
        .from("evaluations")
        .select("*", { count: "exact", head: true })
        .in("status", ["ai_draft", "admin_review"]),
    ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">ダッシュボード</h1>
        <p className="mt-1 text-sm text-slate-600">
          ようこそ、{user.name} さん
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card">
          <div className="text-sm text-slate-500">録音件数</div>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {recordingCount ?? 0}
          </div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-500">承認済み評価</div>
          <div className="mt-2 text-3xl font-bold text-brand-600">
            {approvedCount ?? 0}
          </div>
        </div>
        {admin && (
          <div className="card">
            <div className="text-sm text-slate-500">レビュー待ち</div>
            <div className="mt-2 text-3xl font-bold text-amber-600">
              {pendingReview ?? 0}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/recordings/new" className="btn-primary">
          録音をアップロード
        </Link>
        <Link href="/results" className="btn-secondary">
          評価結果を見る
        </Link>
        {admin && (
          <>
            <Link href="/admin/evaluations" className="btn-secondary">
              評価レビュー
            </Link>
            <Link href="/admin/criteria" className="btn-secondary">
              評価軸の管理
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
