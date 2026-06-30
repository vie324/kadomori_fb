import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser, isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { RecordingBadge, TypeBadge, EvaluationBadge } from "@/components/badges";
import { TranscriptEditor } from "@/components/TranscriptEditor";
import { EvaluateButton } from "@/components/EvaluateButton";
import type { Evaluation, Recording, Transcript } from "@/lib/types";

export default async function RecordingDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const user = await requireUser();
  const admin = isAdmin(user.role);
  const supabase = createClient();

  const { data: recording } = await supabase
    .from("recordings")
    .select("*")
    .eq("id", params.id)
    .single<Recording>();
  if (!recording) notFound();

  const { data: transcript } = await supabase
    .from("transcripts")
    .select("*")
    .eq("recording_id", recording.id)
    .maybeSingle<Transcript>();

  const { data: evaluation } = await supabase
    .from("evaluations")
    .select("*")
    .eq("recording_id", recording.id)
    .order("created_at", { ascending: false })
    .maybeSingle<Evaluation>();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/recordings" className="text-sm text-brand-600 hover:underline">
          ← 録音一覧へ
        </Link>
        <div className="mt-2 flex items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900">
            {recording.title || "（無題）"}
          </h1>
          <TypeBadge type={recording.type} />
          <RecordingBadge status={recording.status} />
        </div>
      </div>

      {recording.status === "failed" && recording.error && (
        <div className="card border-red-200 bg-red-50 text-sm text-red-700">
          エラー: {recording.error}
        </div>
      )}

      {/* 文字起こし */}
      <section className="card space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">文字起こし</h2>
        {recording.status === "transcribing" && (
          <p className="text-sm text-blue-600">
            文字起こし処理中です。しばらくしてから再読み込みしてください。
          </p>
        )}
        {transcript ? (
          <TranscriptEditor transcript={transcript} editable={admin} />
        ) : (
          <p className="text-sm text-slate-500">
            まだ文字起こしがありません。
          </p>
        )}
      </section>

      {/* 評価 */}
      <section className="card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">評価</h2>
          {evaluation && <EvaluationBadge status={evaluation.status} />}
        </div>

        {evaluation ? (
          <div className="flex items-center gap-3">
            {admin ? (
              <Link
                href={`/admin/evaluations/${evaluation.id}`}
                className="btn-primary"
              >
                評価をレビュー / 編集
              </Link>
            ) : evaluation.status === "approved" ? (
              <Link href={`/results/${evaluation.id}`} className="btn-primary">
                評価結果を見る
              </Link>
            ) : (
              <p className="text-sm text-slate-500">
                管理者が確認中です。承認後に結果が公開されます。
              </p>
            )}
          </div>
        ) : admin ? (
          recording.status === "transcribed" || transcript ? (
            <EvaluateButton recordingId={recording.id} />
          ) : (
            <p className="text-sm text-slate-500">
              文字起こし完了後にAI評価を生成できます。
            </p>
          )
        ) : (
          <p className="text-sm text-slate-500">まだ評価はありません。</p>
        )}
      </section>
    </div>
  );
}
