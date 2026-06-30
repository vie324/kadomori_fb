import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { AppUser } from "@/lib/types";

interface StaffStat {
  user: AppUser;
  recordings: number;
  evaluations: number;
  avgScore: number | null;
  lastDate: string | null;
}

const ROLE_LABEL: Record<string, string> = {
  staff: "スタッフ",
  admin: "管理者",
  owner: "オーナー",
};

// 管理者向け: 店舗内メンバーごとの実施回数・記録の集計一覧。
export default async function StaffRecordsPage() {
  await requireAdmin();
  const supabase = createClient();

  const [{ data: members }, { data: recs }, { data: evals }] = await Promise.all([
    supabase.from("users").select("*").order("created_at"),
    supabase.from("recordings").select("staff_id"),
    supabase
      .from("evaluations")
      .select("total_score, approved_at, status, recordings(staff_id)")
      .eq("status", "approved"),
  ]);

  const recCount = new Map<string, number>();
  for (const r of recs ?? []) {
    recCount.set(r.staff_id, (recCount.get(r.staff_id) ?? 0) + 1);
  }

  type EvalRow = {
    total_score: number | null;
    approved_at: string | null;
    recordings: { staff_id: string } | { staff_id: string }[] | null;
  };
  const evalByStaff = new Map<
    string,
    { scores: number[]; last: string | null }
  >();
  for (const e of (evals ?? []) as EvalRow[]) {
    const rec = Array.isArray(e.recordings) ? e.recordings[0] : e.recordings;
    const sid = rec?.staff_id;
    if (!sid) continue;
    const cur = evalByStaff.get(sid) ?? { scores: [], last: null };
    if (e.total_score !== null) cur.scores.push(Number(e.total_score));
    if (e.approved_at && (!cur.last || e.approved_at > cur.last))
      cur.last = e.approved_at;
    evalByStaff.set(sid, cur);
  }

  const stats: StaffStat[] = ((members ?? []) as AppUser[]).map((u) => {
    const ev = evalByStaff.get(u.id);
    const avg =
      ev && ev.scores.length > 0
        ? Math.round(
            (ev.scores.reduce((a, b) => a + b, 0) / ev.scores.length) * 10,
          ) / 10
        : null;
    return {
      user: u,
      recordings: recCount.get(u.id) ?? 0,
      evaluations: ev?.scores.length ?? 0,
      avgScore: avg,
      lastDate: ev?.last ?? null,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-accent text-2xl font-bold text-charcoal-900">
          スタッフ記録
        </h1>
        <p className="mt-2 text-sm text-charcoal-700/70">
          メンバーごとの録音・評価の実施回数と平均スコアの一覧です。
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-gold-100 bg-white/90 shadow-soft">
        <table className="w-full text-sm">
          <thead className="bg-cream-100 text-left text-charcoal-700/70">
            <tr>
              <th className="px-4 py-3 font-medium">スタッフ</th>
              <th className="px-4 py-3 font-medium">録音数</th>
              <th className="px-4 py-3 font-medium">評価数</th>
              <th className="px-4 py-3 font-medium">平均スコア</th>
              <th className="px-4 py-3 font-medium">最終評価日</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gold-100">
            {stats.map((s, i) => (
              <tr
                key={s.user.id}
                style={{ animationDelay: `${i * 40}ms` }}
                className="animate-fade-in-up transition-colors hover:bg-cream-50"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-gold-gradient text-xs font-bold text-charcoal-900">
                      {s.user.name.slice(0, 1)}
                    </span>
                    <div>
                      <div className="font-medium text-charcoal-900">
                        {s.user.name}
                      </div>
                      <div className="text-xs text-charcoal-700/50">
                        {ROLE_LABEL[s.user.role]}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 font-serif text-base text-charcoal-900">
                  {s.recordings}
                </td>
                <td className="px-4 py-3 font-serif text-base text-charcoal-900">
                  {s.evaluations}
                </td>
                <td className="px-4 py-3">
                  <span className="font-serif text-base font-bold text-gold-700">
                    {s.avgScore ?? "—"}
                  </span>
                </td>
                <td className="px-4 py-3 text-charcoal-700/70">
                  {s.lastDate
                    ? new Date(s.lastDate).toLocaleDateString("ja-JP")
                    : "—"}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/admin/staff/${s.user.id}`}
                    className="text-gold-700 hover:underline"
                  >
                    詳細
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
