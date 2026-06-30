import type { EvaluationStatus, RecordingStatus } from "@/lib/types";

const RECORDING_LABEL: Record<RecordingStatus, { text: string; cls: string }> = {
  uploaded: { text: "アップロード済", cls: "bg-slate-100 text-slate-700" },
  transcribing: { text: "文字起こし中", cls: "bg-blue-100 text-blue-700" },
  transcribed: { text: "文字起こし完了", cls: "bg-brand-100 text-brand-700" },
  failed: { text: "失敗", cls: "bg-red-100 text-red-700" },
};

const EVAL_LABEL: Record<EvaluationStatus, { text: string; cls: string }> = {
  ai_draft: { text: "AI下書き", cls: "bg-amber-100 text-amber-700" },
  admin_review: { text: "レビュー中", cls: "bg-blue-100 text-blue-700" },
  approved: { text: "承認済み", cls: "bg-brand-100 text-brand-700" },
};

export function RecordingBadge({ status }: { status: RecordingStatus }) {
  const b = RECORDING_LABEL[status];
  return <span className={`badge ${b.cls}`}>{b.text}</span>;
}

export function EvaluationBadge({ status }: { status: EvaluationStatus }) {
  const b = EVAL_LABEL[status];
  return <span className={`badge ${b.cls}`}>{b.text}</span>;
}

export function TypeBadge({ type }: { type: "counseling" | "talk" }) {
  return (
    <span className="badge bg-slate-100 text-slate-700">
      {type === "counseling" ? "カウンセリング" : "トーク"}
    </span>
  );
}
