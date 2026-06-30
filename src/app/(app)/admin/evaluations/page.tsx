import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { EvaluationBadge } from "@/components/badges";
import type { Evaluation, Recording } from "@/lib/types";

type Row = Evaluation & { recordings: Pick<Recording, "title" | "type"> | null };

export default async function AdminEvaluationsPage() {
  await requireAdmin();
  const supabase = createClient();

  const { data } = await supabase
    .from("evaluations")
    .select("*, recordings(title, type)")
    .order("created_at", { ascending: false });

  const rows = (data ?? []) as Row[];
  const pending = rows.filter((r) => r.status !== "approved");
  const done = rows.filter((r) => r.status === "approved");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">評価レビュー</h1>
        <p className="mt-1 text-sm text-slate-600">
          AIの一次フィードバックを確認・修正し、承認するとスタッフへ公開されます。
        </p>
      </div>

      <Section title="レビュー待ち" rows={pending} empty="レビュー待ちの評価はありません。" />
      <Section title="承認済み" rows={done} empty="承認済みの評価はありません。" />
    </div>
  );
}

function Section({
  title,
  rows,
  empty,
}: {
  title: string;
  rows: Row[];
  empty: string;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {rows.length === 0 ? (
        <div className="card text-sm text-slate-500">{empty}</div>
      ) : (
        <div className="grid gap-3">
          {rows.map((r) => (
            <Link
              key={r.id}
              href={`/admin/evaluations/${r.id}`}
              className="card flex items-center justify-between hover:border-brand-300"
            >
              <div>
                <div className="font-medium text-slate-900">
                  {r.recordings?.title || "（無題）"}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {new Date(r.created_at).toLocaleString("ja-JP")}
                  {r.total_score !== null && ` ・ 総合点 ${r.total_score}`}
                </div>
              </div>
              <EvaluationBadge status={r.status} />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
