import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PrintButton } from "@/components/PrintButton";
import { TypeBadge } from "@/components/badges";
import type {
  AppUser,
  CriteriaItem,
  Evaluation,
  EvaluationItemScore,
  Organization,
  Recording,
} from "@/lib/types";

// スタッフ向け結果画面（承認済みのみ。RLS により未承認は取得不可）。
// PDFダウンロード（印刷）に対応。
export default async function ResultDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const viewer = await requireUser();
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

  const [{ data: staff }, { data: org }, { data: scores }, { data: critItems }] =
    await Promise.all([
      recording
        ? supabase
            .from("users")
            .select("*")
            .eq("id", recording.staff_id)
            .maybeSingle<AppUser>()
        : Promise.resolve({ data: null }),
      supabase
        .from("organizations")
        .select("*")
        .eq("id", viewer.org_id)
        .maybeSingle<Organization>(),
      supabase
        .from("evaluation_item_scores")
        .select("*")
        .eq("evaluation_id", evaluation.id),
      supabase
        .from("criteria_items")
        .select("*")
        .eq("criteria_id", evaluation.criteria_id)
        .order("sort_order"),
    ]);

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

  const approvedDate = evaluation.approved_at
    ? new Date(evaluation.approved_at).toLocaleDateString("ja-JP")
    : "-";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="no-print flex items-center justify-between">
        <Link href="/results" className="text-sm text-gold-700 hover:underline">
          ← 評価結果一覧へ
        </Link>
        <PrintButton />
      </div>

      <div className="print-area space-y-6">
        {/* 印刷用ヘッダー */}
        <div className="card border-gold-200">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-gold-700">
                <span className="text-xl">❦</span>
                <span className="font-serif text-sm font-semibold">
                  {org?.name ?? "店舗"}
                </span>
              </div>
              <h1 className="mt-2 font-serif text-2xl font-bold text-charcoal-900">
                {recording?.title || "（無題）"}
              </h1>
              <div className="mt-2 flex items-center gap-3 text-sm text-charcoal-700/70">
                {recording && <TypeBadge type={recording.type} />}
                <span>担当: {staff?.name ?? "—"}</span>
                <span>承認日: {approvedDate}</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-charcoal-700/60">総合点</div>
              <div className="font-serif text-5xl font-bold">
                <span className="bg-gold-gradient bg-clip-text text-transparent">
                  {evaluation.total_score ?? "-"}
                </span>
              </div>
              <div className="text-xs text-charcoal-700/50">/ 100</div>
            </div>
          </div>
        </div>

        {summary && (
          <div className="card">
            <h2 className="mb-2 text-lg font-semibold text-charcoal-900 heading-accent">
              総評
            </h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-charcoal-800">
              {summary}
            </p>
          </div>
        )}

        <div className="space-y-3">
          {rows.map((r, i) => (
            <div key={i} className="card space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-charcoal-900">{r.label}</h3>
                <span className="font-serif text-lg font-bold text-charcoal-900">
                  {r.score ?? "-"}
                  <span className="text-sm text-charcoal-700/50">
                    {" "}
                    / {r.max_score}
                  </span>
                </span>
              </div>
              {r.comment && (
                <p className="text-sm text-charcoal-800">
                  <span className="text-gold-700">良かった点・コメント: </span>
                  {r.comment}
                </p>
              )}
              {r.improvement && (
                <p className="text-sm text-charcoal-800">
                  <span className="text-gold-700">改善点: </span>
                  {r.improvement}
                </p>
              )}
              {r.suggested && (
                <p className="rounded-lg bg-cream-100 p-3 text-sm text-charcoal-800">
                  <span className="text-gold-700">改善トーク例: </span>
                  {r.suggested}
                </p>
              )}
            </div>
          ))}
        </div>

        <p className="hidden text-center text-xs text-charcoal-700/50 print:block">
          {org?.name ?? ""} ／ 出力日{" "}
          {new Date().toLocaleDateString("ja-JP")}
        </p>
      </div>
    </div>
  );
}
