"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CriteriaType } from "@/lib/types";

interface ItemDraft {
  id?: string;
  label: string;
  description: string;
  max_score: number;
  weight: number;
}

interface TalkRefDraft {
  ideal_flow: string;
  model_script: string;
  key_phrases: string; // 改行区切りで編集
  ng_words: string; // 改行区切りで編集
}

export interface CriteriaFormInitial {
  id?: string;
  type: CriteriaType;
  name: string;
  is_active: boolean;
  items: ItemDraft[];
  talk_reference: TalkRefDraft;
}

const EMPTY_ITEM: ItemDraft = {
  label: "",
  description: "",
  max_score: 5,
  weight: 1,
};

export function CriteriaForm({ initial }: { initial: CriteriaFormInitial }) {
  const router = useRouter();
  const isEdit = Boolean(initial.id);

  const [type] = useState<CriteriaType>(initial.type);
  const [name, setName] = useState(initial.name);
  const [isActive, setIsActive] = useState(initial.is_active);
  const [items, setItems] = useState<ItemDraft[]>(
    initial.items.length ? initial.items : [{ ...EMPTY_ITEM }],
  );
  const [talkRef, setTalkRef] = useState<TalkRefDraft>(initial.talk_reference);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateItem(idx: number, patch: Partial<ItemDraft>) {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }
  function addItem() {
    setItems((prev) => [...prev, { ...EMPTY_ITEM }]);
  }
  function removeItem(idx: number) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  async function submit() {
    setSaving(true);
    setError(null);

    const payload = {
      type,
      name,
      is_active: isActive,
      items: items
        .filter((it) => it.label.trim())
        .map((it, i) => ({
          id: it.id,
          label: it.label,
          description: it.description,
          max_score: Number(it.max_score),
          weight: Number(it.weight),
          sort_order: i,
        })),
      talk_reference:
        type === "talk"
          ? {
              ideal_flow: talkRef.ideal_flow,
              model_script: talkRef.model_script,
              key_phrases: talkRef.key_phrases
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean),
              ng_words: talkRef.ng_words
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean),
            }
          : undefined,
    };

    const res = await fetch(
      isEdit ? `/api/criteria/${initial.id}` : "/api/criteria",
      {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    setSaving(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "保存に失敗しました");
      return;
    }
    router.push("/admin/criteria");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="card space-y-4">
        <div>
          <label className="label">評価軸名</label>
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              type === "counseling"
                ? "例: 初回カウンセリング標準評価軸"
                : "例: 施術トーク標準評価軸"
            }
          />
        </div>
        <div className="flex items-center gap-2">
          <input
            id="active"
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          <label htmlFor="active" className="text-sm text-slate-700">
            有効にする（AI評価で使用する）
          </label>
        </div>
        <p className="text-xs text-slate-500">
          種別: {type === "counseling" ? "カウンセリング評価軸" : "トーク評価軸"}
        </p>
      </div>

      <div className="card space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">評価項目</h2>
        {items.map((it, idx) => (
          <div key={idx} className="rounded-md border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">
                項目 {idx + 1}
              </span>
              <button
                type="button"
                onClick={() => removeItem(idx)}
                className="text-sm text-red-600 hover:underline"
              >
                削除
              </button>
            </div>
            <div className="mt-3 space-y-3">
              <input
                className="input"
                placeholder="項目名（例: 主訴のヒアリング）"
                value={it.label}
                onChange={(e) => updateItem(idx, { label: e.target.value })}
              />
              <textarea
                className="input"
                placeholder="評価基準（ルーブリック）: どういう状態が高得点かを記述"
                value={it.description}
                onChange={(e) =>
                  updateItem(idx, { description: e.target.value })
                }
              />
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="label">配点</label>
                  <input
                    type="number"
                    min={1}
                    className="input"
                    value={it.max_score}
                    onChange={(e) =>
                      updateItem(idx, { max_score: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="flex-1">
                  <label className="label">重み</label>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    className="input"
                    value={it.weight}
                    onChange={(e) =>
                      updateItem(idx, { weight: Number(e.target.value) })
                    }
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
        <button type="button" onClick={addItem} className="btn-secondary">
          ＋ 項目を追加
        </button>
      </div>

      {type === "talk" && (
        <div className="card space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            トーク参考軸（AI評価に注入されます）
          </h2>
          <div>
            <label className="label">理想的なトークの流れ</label>
            <textarea
              className="input min-h-[100px]"
              value={talkRef.ideal_flow}
              onChange={(e) =>
                setTalkRef({ ...talkRef, ideal_flow: e.target.value })
              }
            />
          </div>
          <div>
            <label className="label">模範トークスクリプト</label>
            <textarea
              className="input min-h-[120px]"
              value={talkRef.model_script}
              onChange={(e) =>
                setTalkRef({ ...talkRef, model_script: e.target.value })
              }
            />
          </div>
          <div>
            <label className="label">キーフレーズ（1行に1つ）</label>
            <textarea
              className="input"
              value={talkRef.key_phrases}
              onChange={(e) =>
                setTalkRef({ ...talkRef, key_phrases: e.target.value })
              }
            />
          </div>
          <div>
            <label className="label">NGワード（1行に1つ）</label>
            <textarea
              className="input"
              value={talkRef.ng_words}
              onChange={(e) =>
                setTalkRef({ ...talkRef, ng_words: e.target.value })
              }
            />
          </div>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-3">
        <button onClick={submit} className="btn-primary" disabled={saving}>
          {saving ? "保存中..." : "保存する"}
        </button>
        <button
          onClick={() => router.push("/admin/criteria")}
          className="btn-secondary"
        >
          キャンセル
        </button>
      </div>
    </div>
  );
}
