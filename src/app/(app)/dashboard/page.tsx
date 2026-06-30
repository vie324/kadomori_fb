import Link from "next/link";
import { requireUser, isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

function StatCard({
  label,
  value,
  unit,
  accent,
  delay,
}: {
  label: string;
  value: string | number;
  unit?: string;
  accent?: boolean;
  delay: number;
}) {
  return (
    <div
      style={{ animationDelay: `${delay}ms` }}
      className="card card-hover animate-fade-in-up"
    >
      <div className="text-sm text-charcoal-700/70">{label}</div>
      <div
        className={`mt-2 font-serif text-3xl font-bold ${
          accent
            ? "bg-gold-gradient bg-clip-text text-transparent"
            : "text-charcoal-900"
        }`}
      >
        {value}
        {unit && (
          <span className="ml-1 text-sm font-normal text-charcoal-700/50">
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}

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

  // 平均スコア（承認済み）
  const { data: approvedScores } = await supabase
    .from("evaluations")
    .select("total_score")
    .eq("status", "approved")
    .not("total_score", "is", null);
  const scores = (approvedScores ?? [])
    .map((e) => Number(e.total_score))
    .filter((n) => !Number.isNaN(n));
  const avgScore =
    scores.length > 0
      ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
      : null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="heading-accent text-2xl font-bold text-charcoal-900">
          ダッシュボード
        </h1>
        <p className="mt-2 text-sm text-charcoal-700/70">
          ようこそ、{user.name} さん
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="録音件数" value={recordingCount ?? 0} unit="件" delay={0} />
        <StatCard
          label="承認済み評価"
          value={approvedCount ?? 0}
          unit="件"
          accent
          delay={80}
        />
        <StatCard
          label="平均スコア"
          value={avgScore ?? "—"}
          unit={avgScore !== null ? "/ 100" : ""}
          accent
          delay={160}
        />
        {admin && (
          <StatCard
            label="レビュー待ち"
            value={pendingReview ?? 0}
            unit="件"
            delay={240}
          />
        )}
      </div>

      <div className="gold-rule" />

      <div className="flex flex-wrap gap-3">
        <Link href="/recordings/new" className="btn-primary">
          ＋ 録音をアップロード
        </Link>
        <Link href="/results" className="btn-secondary">
          評価結果を見る
        </Link>
        {admin && (
          <>
            <Link href="/admin/evaluations" className="btn-secondary">
              評価レビュー
            </Link>
            <Link href="/admin/staff" className="btn-secondary">
              スタッフ記録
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
