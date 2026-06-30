import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { TypeBadge } from "@/components/badges";
import type { EvaluationCriteria } from "@/lib/types";

export default async function CriteriaListPage() {
  await requireAdmin();
  const supabase = createClient();
  const { data } = await supabase
    .from("evaluation_criteria")
    .select("*")
    .order("type")
    .order("created_at", { ascending: false });

  const criteria = (data ?? []) as EvaluationCriteria[];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">評価軸の管理</h1>
          <p className="mt-1 text-sm text-slate-600">
            カウンセリング軸・トーク軸を店舗ごとに自由にカスタマイズできます。
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/criteria/new?type=counseling" className="btn-secondary">
            ＋ カウンセリング軸
          </Link>
          <Link href="/admin/criteria/new?type=talk" className="btn-primary">
            ＋ トーク軸
          </Link>
        </div>
      </div>

      {criteria.length === 0 ? (
        <div className="card text-center text-sm text-slate-500">
          評価軸がまだありません。まず作成してください。
        </div>
      ) : (
        <div className="grid gap-3">
          {criteria.map((c) => (
            <Link
              key={c.id}
              href={`/admin/criteria/${c.id}`}
              className="card flex items-center justify-between hover:border-brand-300"
            >
              <div className="flex items-center gap-3">
                <TypeBadge type={c.type} />
                <span className="font-medium text-slate-900">{c.name}</span>
                <span className="text-xs text-slate-400">v{c.version}</span>
              </div>
              <span
                className={`badge ${
                  c.is_active
                    ? "bg-brand-100 text-brand-700"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {c.is_active ? "有効" : "無効"}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
