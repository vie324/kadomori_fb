import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type {
  CriteriaItem,
  Evaluation,
  EvaluationItemScore,
  Recording,
} from "@/lib/types";

// スタッフ向け結果画面（承認済みのみ。RLS により未承認は取得不可）。
export default async function ResultDetailPage({
  params,
}: {
  params: { id: string };
}) {
  await requireUser();
  const supabase = createClient();

  const { data: evaluation } = await supabase
    .from("evaluations")
    .select("*")
    .eq("id", params.id)
    .eq("status", "approved")
    .maybeSingle<Evaluation>();
  if (!evaluation) notFound();

  const { data: recording } = await supabase
    .from("recordings")
    .select("*")
    .eq("id", evaluation.recording_id)
    .single<Recording>();

  const { data: scores } = await supabase
    .from("evaluation_item_scores")
    .select("*")
    .eq("evaluation_id", evaluation.id);

  const { data: critItems } = await supabase
    .from("criteria_items")
    .select("*")
    .eq("criteria_id", evaluation.criteria_id)
    .order("sort_order");

  const itemMap = new Map(
    ((critItems ?? []) as CriteriaItem[]).map((i) => [i.id, i]),
  );

  const rows = ((scores ?? []) as EvaluationItemScore[])
    .map((s) => {
      const ci = itemMap.get(s.criteria_item_id);
      return {
        label: ci?.label ?? "(項目)",
        sort: ci?.sort_order ?? 999,
        max_score: ci?.max_score ?? 5,
        // 公開スコアは管理者値を優先（未入力ならAI値）
        score: s.admin_score ?? s.ai_score,
        comment: s.admin_comment || s.ai_good_points,
        improvement: s.ai_improvement_points,
        suggested: s.ai_suggested_script,
      };
    })
    .sort((a, b) => a.sort - b.sort);

  const summary = evaluation.admin_feedback.overall_comment
    ? evaluation.admin_feedback.overall_comment
    : evaluation.ai_feedback.overall_comment;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/results" className="text-sm text-brand-600 hover:underline">
          ← 評価結果一覧へ
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          {recording?.title || "（無題）"}
        </h1>
      </div>

      <div className="card flex items-center justify-between">
        <div>
          <div className="text-sm text-slate-500">総合点</div>
          <div className="text-xs text-slate-400">
            承認日{" "}
            {evaluation.approved_at
              ? new Date(evaluation.approved_at).toLocaleDateString("ja-JP")
              : "-"}
          </div>
        </div>
        <div className="text-4xl font-bold text-brand-600">
          {evaluation.total_score ?? "-"}
          <span className="text-base text-slate-400"> / 100</span>
        </div>
      </div>

      {summary && (
        <div className="card">
          <h2 className="mb-2 text-lg font-semibold text-slate-900">総評</h2>
          <p className="whitespace-pre-wrap text-sm text-slate-700">{summary}</p>
        </div>
      )}

      <div className="space-y-3">
        {rows.map((r, i) => (
          <div key={i} className="card space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">{r.label}</h3>
              <span className="text-lg font-bold text-slate-900">
                {r.score ?? "-"}
                <span className="text-sm text-slate-400"> / {r.max_score}</span>
              </span>
            </div>
            {r.comment && (
              <p className="text-sm text-slate-700">
                <span className="text-slate-500">良かった点・コメント: </span>
                {r.comment}
              </p>
            )}
            {r.improvement && (
              <p className="text-sm text-slate-700">
                <span className="text-slate-500">改善点: </span>
                {r.improvement}
              </p>
            )}
            {r.suggested && (
              <p className="rounded-md bg-slate-50 p-3 text-sm text-slate-700">
                <span className="text-slate-500">改善トーク例: </span>
                {r.suggested}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
