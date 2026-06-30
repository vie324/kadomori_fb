"use client";

import { useState } from "react";
import type { SpeakerSegment, Transcript } from "@/lib/types";

// 文字起こしの手動修正エディタ（管理者用）。
// edited_text の編集と、行ごとの話者ラベル付与をサポート。
export function TranscriptEditor({
  transcript,
  editable,
}: {
  transcript: Transcript;
  editable: boolean;
}) {
  const initialText = transcript.edited_text || transcript.raw_text;
  const [text, setText] = useState(initialText);
  const [segments, setSegments] = useState<SpeakerSegment[]>(
    transcript.speaker_labels?.length
      ? transcript.speaker_labels
      : initialText
          .split(/\n+/)
          .filter((l) => l.trim())
          .map((l) => ({ speaker: "unknown" as const, text: l })),
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function rebuildSegmentsFromText(value: string) {
    setText(value);
    setSegments(
      value
        .split(/\n+/)
        .filter((l) => l.trim())
        .map((l) => ({ speaker: "unknown" as const, text: l })),
    );
  }

  function setSpeaker(idx: number, speaker: SpeakerSegment["speaker"]) {
    setSegments((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, speaker } : s)),
    );
  }

  async function save() {
    setSaving(true);
    setSaved(false);
    await fetch(`/api/transcripts/${transcript.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ edited_text: text, speaker_labels: segments }),
    });
    setSaving(false);
    setSaved(true);
  }

  if (!editable) {
    return (
      <div className="whitespace-pre-wrap rounded-md bg-slate-50 p-4 text-sm text-slate-700">
        {initialText || "（文字起こしがありません）"}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="label">文字起こしテキスト（修正可）</label>
        <textarea
          className="input min-h-[180px] font-mono"
          value={text}
          onChange={(e) => rebuildSegmentsFromText(e.target.value)}
        />
        <p className="mt-1 text-xs text-slate-500">
          改行ごとに1発話として扱われ、下の話者ラベルに反映されます。
        </p>
      </div>

      <div>
        <label className="label">話者ラベル付与</label>
        <div className="space-y-2">
          {segments.map((seg, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <select
                className="input w-32 shrink-0"
                value={seg.speaker}
                onChange={(e) =>
                  setSpeaker(idx, e.target.value as SpeakerSegment["speaker"])
                }
              >
                <option value="counselor">カウンセラー</option>
                <option value="patient">患者</option>
                <option value="unknown">不明</option>
              </select>
              <p className="flex-1 rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
                {seg.text}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button onClick={save} className="btn-primary" disabled={saving}>
          {saving ? "保存中..." : "文字起こしを保存"}
        </button>
        {saved && <span className="text-sm text-brand-600">保存しました</span>}
      </div>
    </div>
  );
}
