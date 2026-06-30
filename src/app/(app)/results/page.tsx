import Link from "next/link";
import { requireUser, isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ScoreTrendChart, type TrendPoint } from "@/components/ScoreTrendChart";
import type { Evaluation, Recording } from "@/lib/types";

type Row = Evaluation & { recordings: Pick<Recording, "title" | "type"> | null };

// 承認済み評価のみ表示（RLS によりスタッフは自分の承認済み評価だけ取得できる）。
export default async function ResultsPage() {
  const user = await requireUser();
  const supabase = createClient();

  const { data } = await supabase
    .from("evaluations")
    .select("*, recordings(title, type)")
    .eq("status", "approved")
    .order("approved_at", { ascending: false });

  const rows = (data ?? []) as Row[];

  const trend: TrendPoint[] = [...rows]
    .reverse()
    .filter((r) => r.total_score !== null)
    .map((r) => ({
      date: new Date(r.approved_at ?? r.created_at).toLocaleDateString("ja-JP", {
        month: "numeric",
        day: "numeric",
      }),
      score: Number(r.total_score),
    }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">評価結果</h1>
        <p className="mt-1 text-sm text-slate-600">
          {isAdmin(user.role)
            ? "店舗内の承認済み評価の一覧です。"
            : "あなたの承認済み評価の一覧です。"}
        </p>
      </div>

      <div className="card">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">
          スコア推移（総合点）
        </h2>
        <ScoreTrendChart data={trend} />
      </div>

      {rows.length === 0 ? (
        <div className="card text-center text-sm text-slate-500">
          承認済みの評価がまだありません。
        </div>
      ) : (
        <div className="grid gap-3">
          {rows.map((r) => (
            <Link
              key={r.id}
              href={`/results/${r.id}`}
              className="card flex items-center justify-between hover:border-brand-300"
            >
              <div>
                <div className="font-medium text-slate-900">
                  {r.recordings?.title || "（無題）"}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {new Date(r.approved_at ?? r.created_at).toLocaleDateString(
                    "ja-JP",
                  )}
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-brand-600">
                  {r.total_score ?? "-"}
                </div>
                <div className="text-xs text-slate-400">/ 100</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
