import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ScoreTrendChart, type TrendPoint } from "@/components/ScoreTrendChart";
import { EvaluationBadge, TypeBadge } from "@/components/badges";
import type { AppUser, CriteriaType, EvaluationStatus } from "@/lib/types";

interface HistoryRow {
  id: string;
  title: string;
  type: CriteriaType;
  status: EvaluationStatus;
  total_score: number | null;
  approved_at: string | null;
  created_at: string;
}

// 管理者向け: 個別スタッフの累積記録・スコア推移・評価履歴。
export default async function StaffDetailPage({
  params,
}: {
  params: { id: string };
}) {
  await requireAdmin();
  const supabase = createClient();

  const { data: staff } = await supabase
    .from("users")
    .select("*")
    .eq("id", params.id)
    .maybeSingle<AppUser>();
  if (!staff) notFound();

  const [{ count: recordingCount }, { data: evalData }] = await Promise.all([
    supabase
      .from("recordings")
      .select("*", { count: "exact", head: true })
      .eq("staff_id", params.id),
    supabase
      .from("evaluations")
      .select(
        "id, status, total_score, approved_at, created_at, recordings!inner(title, type, staff_id)",
      )
      .eq("recordings.staff_id", params.id)
      .order("created_at", { ascending: false }),
  ]);

  type Raw = {
    id: string;
    status: EvaluationStatus;
    total_score: number | null;
    approved_at: string | null;
    created_at: string;
    recordings:
      | { title: string; type: CriteriaType }
      | { title: string; type: CriteriaType }[]
      | null;
  };

  const history: HistoryRow[] = ((evalData ?? []) as Raw[]).map((e) => {
    const rec = Array.isArray(e.recordings) ? e.recordings[0] : e.recordings;
    return {
      id: e.id,
      title: rec?.title || "（無題）",
      type: rec?.type ?? "counseling",
      status: e.status,
      total_score: e.total_score,
      approved_at: e.approved_at,
      created_at: e.created_at,
    };
  });

  const approved = history.filter((h) => h.status === "approved");
  const scores = approved
    .map((h) => h.total_score)
    .filter((n): n is number => n !== null);
  const avg =
    scores.length > 0
      ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
      : null;
  const best = scores.length > 0 ? Math.max(...scores) : null;

  const trend: TrendPoint[] = [...approved]
    .reverse()
    .filter((h) => h.total_score !== null)
    .map((h) => ({
      date: new Date(h.approved_at ?? h.created_at).toLocaleDateString("ja-JP", {
        month: "numeric",
        day: "numeric",
      }),
      score: Number(h.total_score),
    }));

  return (
    <div className="space-y-6">
      <Link
        href="/admin/staff"
        className="text-sm text-gold-700 hover:underline"
      >
        ← スタッフ記録一覧へ
      </Link>

      <div className="flex items-center gap-4">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-gold-gradient font-serif text-xl font-bold text-charcoal-900 shadow-gold">
          {staff.name.slice(0, 1)}
        </span>
        <div>
          <h1 className="font-serif text-2xl font-bold text-charcoal-900">
            {staff.name}
          </h1>
          <p className="text-sm text-charcoal-700/60">{staff.email}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "録音数", value: recordingCount ?? 0, unit: "件" },
          { label: "評価数（承認済み）", value: approved.length, unit: "件" },
          { label: "平均スコア", value: avg ?? "—", unit: avg !== null ? "/100" : "", accent: true },
          { label: "最高スコア", value: best ?? "—", unit: best !== null ? "/100" : "", accent: true },
        ].map((s, i) => (
          <div
            key={s.label}
            style={{ animationDelay: `${i * 80}ms` }}
            className="card card-hover animate-fade-in-up"
          >
            <div className="text-sm text-charcoal-700/70">{s.label}</div>
            <div
              className={`mt-2 font-serif text-3xl font-bold ${
                s.accent
                  ? "bg-gold-gradient bg-clip-text text-transparent"
                  : "text-charcoal-900"
              }`}
            >
              {s.value}
              {s.unit && (
                <span className="ml-1 text-sm font-normal text-charcoal-700/50">
                  {s.unit}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <h2 className="mb-3 text-lg font-semibold text-charcoal-900 heading-accent">
          スコア推移
        </h2>
        <ScoreTrendChart data={trend} />
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold text-charcoal-900 heading-accent">
          評価履歴
        </h2>
        {history.length === 0 ? (
          <div className="card text-sm text-charcoal-700/60">
            評価履歴がまだありません。
          </div>
        ) : (
          <div className="grid gap-3">
            {history.map((h) => (
              <Link
                key={h.id}
                href={`/admin/evaluations/${h.id}`}
                className="card card-hover flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-charcoal-900">
                      {h.title}
                    </span>
                    <TypeBadge type={h.type} />
                    <EvaluationBadge status={h.status} />
                  </div>
                  <div className="mt-1 text-xs text-charcoal-700/50">
                    {new Date(h.approved_at ?? h.created_at).toLocaleDateString(
                      "ja-JP",
                    )}
                  </div>
                </div>
                <div className="font-serif text-2xl font-bold text-gold-700">
                  {h.total_score ?? "—"}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
