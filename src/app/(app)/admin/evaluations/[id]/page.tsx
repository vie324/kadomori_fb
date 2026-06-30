import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { EvaluationBadge } from "@/components/badges";
import { ReviewForm, type ReviewItem } from "@/components/ReviewForm";
import type {
  CriteriaItem,
  Evaluation,
  EvaluationItemScore,
  Recording,
} from "@/lib/types";

export default async function ReviewEvaluationPage({
  params,
}: {
  params: { id: string };
}) {
  await requireAdmin();
  const supabase = createClient();

  const { data: evaluation } = await supabase
    .from("evaluations")
    .select("*")
    .eq("id", params.id)
    .single<Evaluation>();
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

  const items: ReviewItem[] = ((scores ?? []) as EvaluationItemScore[])
    .map((s) => {
      const ci = itemMap.get(s.criteria_item_id);
      return {
        id: s.id,
        label: ci?.label ?? "(削除された項目)",
        max_score: ci?.max_score ?? 5,
        sort: ci?.sort_order ?? 999,
        ai_score: s.ai_score,
        ai_good_points: s.ai_good_points,
        ai_improvement_points: s.ai_improvement_points,
        ai_suggested_script: s.ai_suggested_script,
        admin_score: s.admin_score,
        admin_comment: s.admin_comment,
        admin_action: s.admin_action,
      };
    })
    .sort((a, b) => a.sort - b.sort)
    .map(({ sort, ...rest }) => rest);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href="/admin/evaluations"
          className="text-sm text-brand-600 hover:underline"
        >
          ← 評価レビュー一覧へ
        </Link>
        <div className="mt-2 flex items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900">
            {recording?.title || "（無題）"}
          </h1>
          <EvaluationBadge status={evaluation.status} />
        </div>
        <Link
          href={`/recordings/${evaluation.recording_id}`}
          className="mt-1 inline-block text-sm text-slate-500 hover:underline"
        >
          録音・文字起こしを見る
        </Link>
      </div>

      <ReviewForm
        evaluationId={evaluation.id}
        status={evaluation.status}
        aiSummary={evaluation.ai_feedback}
        adminSummary={evaluation.admin_feedback}
        items={items}
      />
    </div>
  );
}
