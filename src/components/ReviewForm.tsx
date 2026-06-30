"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AdminAction, FeedbackSummary } from "@/lib/types";

export interface ReviewItem {
  id: string; // evaluation_item_scores.id
  label: string;
  max_score: number;
  ai_score: number | null;
  ai_good_points: string;
  ai_improvement_points: string;
  ai_suggested_script: string;
  admin_score: number | null;
  admin_comment: string;
  admin_action: AdminAction;
}

const ACTION_LABEL: Record<AdminAction, string> = {
  pending: "未確認",
  accepted: "採用",
  rejected: "却下",
  modified: "修正",
};

export function ReviewForm({
  evaluationId,
  status,
  aiSummary,
  adminSummary,
  items: initialItems,
}: {
  evaluationId: string;
  status: string;
  aiSummary: FeedbackSummary;
  adminSummary: FeedbackSummary;
  items: ReviewItem[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<ReviewItem[]>(initialItems);
  const [overall, setOverall] = useState(
    adminSummary.overall_comment ?? aiSummary.overall_comment ?? "",
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const approved = status === "approved";

  function patchItem(id: string, patch: Partial<ReviewItem>) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }

  async function save(approve: boolean) {
    setSaving(true);
    setMessage(null);
    const body = {
      admin_feedback: {
        overall_comment: overall,
        strengths: aiSummary.strengths ?? [],
        priorities: aiSummary.priorities ?? [],
      },
      items: items.map((it) => ({
        id: it.id,
        admin_score: it.admin_score,
        admin_comment: it.admin_comment,
        admin_action: it.admin_action,
      })),
      approve,
    };
    const res = await fetch(`/api/evaluations/${evaluationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setMessage(data.error || "保存に失敗しました");
      return;
    }
    if (approve) {
      router.push("/admin/evaluations");
      router.refresh();
    } else {
      setMessage("下書きを保存しました");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
        ⚠️ AIの評価は<strong>下書き・叩き台</strong>です。各項目を確認・上書き・承認してください。
      </div>

      {/* 全体所見 */}
      <div className="card space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">全体所見</h2>
        {aiSummary.strengths && aiSummary.strengths.length > 0 && (
          <div className="text-sm">
            <span className="font-medium text-slate-700">AIが挙げた良かった点: </span>
            <ul className="ml-5 list-disc text-slate-600">
              {aiSummary.strengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        )}
        {aiSummary.priorities && aiSummary.priorities.length > 0 && (
          <div className="text-sm">
            <span className="font-medium text-slate-700">AIが挙げた改善優先点: </span>
            <ul className="ml-5 list-disc text-slate-600">
              {aiSummary.priorities.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        )}
        <div>
          <label className="label">管理者の総評（スタッフに公開されます）</label>
          <textarea
            className="input min-h-[100px]"
            value={overall}
            onChange={(e) => setOverall(e.target.value)}
            disabled={approved}
          />
        </div>
      </div>

      {/* 項目別 */}
      <div className="space-y-4">
        {items.map((it) => (
          <div key={it.id} className="card space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">{it.label}</h3>
              <span className="text-xs text-slate-400">
                配点 {it.max_score}
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {/* AI 提案 */}
              <div className="space-y-2 rounded-md bg-slate-50 p-3 text-sm">
                <div className="font-medium text-slate-600">AI一次評価（下書き）</div>
                <div>
                  スコア: <strong>{it.ai_score ?? "-"}</strong> / {it.max_score}
                </div>
                {it.ai_good_points && (
                  <p>
                    <span className="text-slate-500">良かった点: </span>
                    {it.ai_good_points}
                  </p>
                )}
                {it.ai_improvement_points && (
                  <p>
                    <span className="text-slate-500">改善点: </span>
                    {it.ai_improvement_points}
                  </p>
                )}
                {it.ai_suggested_script && (
                  <p className="rounded bg-white p-2">
                    <span className="text-slate-500">改善トーク例: </span>
                    {it.ai_suggested_script}
                  </p>
                )}
              </div>

              {/* 管理者評価 */}
              <div className="space-y-2">
                <div className="font-medium text-slate-600">管理者評価</div>
                <div className="flex items-center gap-2">
                  <label className="text-sm text-slate-600">スコア</label>
                  <input
                    type="number"
                    min={0}
                    max={it.max_score}
                    className="input w-24"
                    value={it.admin_score ?? ""}
                    placeholder={String(it.ai_score ?? "")}
                    disabled={approved}
                    onChange={(e) =>
                      patchItem(it.id, {
                        admin_score:
                          e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                  />
                </div>
                <textarea
                  className="input"
                  placeholder="コメント（任意・スタッフに公開）"
                  value={it.admin_comment}
                  disabled={approved}
                  onChange={(e) =>
                    patchItem(it.id, { admin_comment: e.target.value })
                  }
                />
                <div className="flex gap-2">
                  {(["accepted", "modified", "rejected"] as AdminAction[]).map(
                    (a) => (
                      <button
                        key={a}
                        type="button"
                        disabled={approved}
                        onClick={() => patchItem(it.id, { admin_action: a })}
                        className={`badge cursor-pointer ${
                          it.admin_action === a
                            ? "bg-brand-600 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {ACTION_LABEL[a]}
                      </button>
                    ),
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {message && <p className="text-sm text-slate-600">{message}</p>}

      {!approved && (
        <div className="flex gap-3">
          <button
            onClick={() => save(false)}
            className="btn-secondary"
            disabled={saving}
          >
            下書き保存
          </button>
          <button
            onClick={() => save(true)}
            className="btn-primary"
            disabled={saving}
          >
            承認してスタッフに公開
          </button>
        </div>
      )}
      {approved && (
        <div className="rounded-md border border-brand-200 bg-brand-50 p-3 text-sm text-brand-700">
          この評価は承認済みです。スタッフに公開されています。
        </div>
      )}
    </div>
  );
}
