"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CriteriaType } from "@/lib/types";

export default function NewRecordingPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [type, setType] = useState<CriteriaType>("counseling");
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!file) {
      setError("音声ファイルを選択してください");
      return;
    }
    setLoading(true);

    // 1. アップロード
    setStatus("アップロード中...");
    const form = new FormData();
    form.append("audio", file);
    form.append("type", type);
    form.append("title", title);
    const res = await fetch("/api/recordings", { method: "POST", body: form });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "アップロードに失敗しました");
      setLoading(false);
      setStatus(null);
      return;
    }
    const { id } = (await res.json()) as { id: string };

    // 2. 文字起こしジョブ起動
    setStatus("文字起こし中...（録音時間により数分かかる場合があります）");
    await fetch(`/api/recordings/${id}/transcribe`, { method: "POST" });

    setLoading(false);
    router.push(`/recordings/${id}`);
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">録音をアップロード</h1>

      <form onSubmit={handleSubmit} className="card space-y-4">
        <div>
          <label className="label">タイトル</label>
          <input
            className="input"
            placeholder="例: 田中様 初回カウンセリング"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div>
          <label className="label">種別</label>
          <select
            className="input"
            value={type}
            onChange={(e) => setType(e.target.value as CriteriaType)}
          >
            <option value="counseling">初回カウンセリング</option>
            <option value="talk">施術中のトーク</option>
          </select>
        </div>

        <div>
          <label className="label">音声ファイル（mp3 / m4a / wav）</label>
          <input
            type="file"
            accept=".mp3,.m4a,.wav,audio/*"
            className="input"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </div>

        {status && <p className="text-sm text-blue-600">{status}</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}

        <button type="submit" className="btn-primary w-full" disabled={loading}>
          {loading ? "処理中..." : "アップロードして文字起こし"}
        </button>
      </form>
    </div>
  );
}
