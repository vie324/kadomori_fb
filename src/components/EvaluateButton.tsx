"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// AI 一次フィードバックを生成するボタン（管理者用）。
export function EvaluateButton({ recordingId }: { recordingId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/recordings/${recordingId}/evaluate`, {
      method: "POST",
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "AI評価の生成に失敗しました");
      setLoading(false);
      return;
    }
    const { id } = (await res.json()) as { id: string };
    router.push(`/admin/evaluations/${id}`);
  }

  return (
    <div className="space-y-2">
      <button onClick={run} className="btn-primary" disabled={loading}>
        {loading ? "AI評価を生成中..." : "AI一次フィードバックを生成"}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <p className="text-xs text-slate-500">
        ※ 生成される評価はあくまで「下書き・叩き台」です。管理者が確認・修正のうえ承認してください。
      </p>
    </div>
  );
}
