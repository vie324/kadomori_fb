import type { EvaluationStatus, RecordingStatus } from "@/lib/types";

const RECORDING_LABEL: Record<RecordingStatus, { text: string; cls: string }> = {
  uploaded: { text: "アップロード済", cls: "bg-cream-200 text-charcoal-700" },
  transcribing: { text: "文字起こし中", cls: "bg-blue-50 text-blue-700" },
  transcribed: { text: "文字起こし完了", cls: "bg-gold-100 text-gold-800" },
  failed: { text: "失敗", cls: "bg-red-50 text-red-700" },
};

const EVAL_LABEL: Record<EvaluationStatus, { text: string; cls: string }> = {
  ai_draft: { text: "AI下書き", cls: "bg-amber-50 text-amber-800" },
  admin_review: { text: "レビュー中", cls: "bg-blue-50 text-blue-700" },
  approved: { text: "承認済み", cls: "bg-gold-100 text-gold-800 ring-1 ring-gold-300" },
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
    <span className="badge border border-gold-200 bg-cream-50 text-charcoal-700">
      {type === "counseling" ? "カウンセリング" : "トーク"}
    </span>
  );
}
