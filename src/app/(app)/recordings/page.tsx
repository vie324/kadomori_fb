import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { RecordingBadge, TypeBadge } from "@/components/badges";
import type { Recording } from "@/lib/types";

export default async function RecordingsPage() {
  await requireUser();
  const supabase = createClient();
  const { data } = await supabase
    .from("recordings")
    .select("*")
    .order("created_at", { ascending: false });

  const recordings = (data ?? []) as Recording[];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">録音一覧</h1>
        <Link href="/recordings/new" className="btn-primary">
          新規アップロード
        </Link>
      </div>

      {recordings.length === 0 ? (
        <div className="card text-center text-sm text-slate-500">
          録音がまだありません。
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">タイトル</th>
                <th className="px-4 py-3 font-medium">種別</th>
                <th className="px-4 py-3 font-medium">状態</th>
                <th className="px-4 py-3 font-medium">作成日</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recordings.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {r.title || "（無題）"}
                  </td>
                  <td className="px-4 py-3">
                    <TypeBadge type={r.type} />
                  </td>
                  <td className="px-4 py-3">
                    <RecordingBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {new Date(r.created_at).toLocaleDateString("ja-JP")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/recordings/${r.id}`}
                      className="text-brand-600 hover:underline"
                    >
                      詳細
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
