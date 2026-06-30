import type {
  CriteriaItem,
  CriteriaType,
  SpeakerSegment,
  TalkReference,
} from "@/lib/types";

// 評価軸（項目・ルーブリック・トーク参考軸）を構造化してプロンプトへ注入する。

export interface PromptInput {
  criteriaType: CriteriaType;
  criteriaName: string;
  items: CriteriaItem[];
  talkReference: TalkReference | null;
  transcriptText: string;
  speakerLabels: SpeakerSegment[];
}

export const SYSTEM_PROMPT = `あなたは鍼灸整体院のスタッフ教育を担当する評価者です。
以下の評価軸に厳密に従い、建設的かつ具体的にフィードバックしてください。
評価は必ず日本語で行い、現場ですぐ使える実践的な助言を心がけてください。
スコアは各項目の最大配点（max_score）を上限とし、ルーブリックに基づいて根拠を持って採点してください。`;

function buildSpeakerText(
  transcriptText: string,
  speakerLabels: SpeakerSegment[],
): string {
  if (speakerLabels && speakerLabels.length > 0) {
    const map: Record<string, string> = {
      counselor: "カウンセラー",
      patient: "患者",
      unknown: "不明",
    };
    return speakerLabels
      .map((s) => `${map[s.speaker] ?? "不明"}: ${s.text}`)
      .join("\n");
  }
  return transcriptText;
}

function buildCriteriaBlock(items: CriteriaItem[]): string {
  return items
    .map(
      (it, i) =>
        `${i + 1}. [criteria_item_id: ${it.id}] ${it.label}\n` +
        `   - 配点(max_score): ${it.max_score}\n` +
        `   - 重み(weight): ${it.weight}\n` +
        `   - 評価基準(ルーブリック): ${it.description || "（未設定）"}`,
    )
    .join("\n");
}

function buildTalkReferenceBlock(ref: TalkReference | null): string {
  if (!ref) return "（トーク参考軸の登録なし）";
  const keyPhrases = ref.key_phrases?.length
    ? ref.key_phrases.join(" / ")
    : "（なし）";
  const ngWords = ref.ng_words?.length ? ref.ng_words.join(" / ") : "（なし）";
  return [
    `■ 理想的なトークの流れ:\n${ref.ideal_flow || "（未設定）"}`,
    `■ 模範トークスクリプト:\n${ref.model_script || "（未設定）"}`,
    `■ 押さえるべきキーフレーズ: ${keyPhrases}`,
    `■ 使ってはいけないNGワード: ${ngWords}`,
  ].join("\n\n");
}

export function buildUserPrompt(input: PromptInput): string {
  const typeLabel =
    input.criteriaType === "counseling"
      ? "初回カウンセリング"
      : "施術中のトーク";

  return `# 評価対象
${typeLabel}の録音を文字起こししたものです。評価軸「${input.criteriaName}」に基づいて評価してください。

# 評価項目（ルーブリック・配点）
${buildCriteriaBlock(input.items)}

# トーク参考軸
${buildTalkReferenceBlock(input.talkReference)}

# 文字起こし（話者ラベル付き）
"""
${buildSpeakerText(input.transcriptText, input.speakerLabels)}
"""

# 指示
- 各評価項目について、score / good_points / improvement_points / suggested_script を必ず含めてください。
- score は該当項目の max_score を上限とした数値。
- suggested_script は「こう言い換えると良い」という改善版トーク例（具体的な発話例）。
- overall_comment に全体所見、strengths に良かった点、priorities に優先的に改善すべき点を入れてください。
- criteria_item_id は上記で指定した ID をそのまま使ってください（すべての項目を漏れなく評価）。`;
}

// Claude へ要求する JSON スキーマ（output_config.format 用）
export function buildResponseSchema(items: CriteriaItem[]) {
  return {
    type: "object",
    properties: {
      overall_comment: { type: "string" },
      strengths: { type: "array", items: { type: "string" } },
      priorities: { type: "array", items: { type: "string" } },
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            criteria_item_id: { type: "string" },
            score: { type: "number" },
            good_points: { type: "string" },
            improvement_points: { type: "string" },
            suggested_script: { type: "string" },
          },
          required: [
            "criteria_item_id",
            "score",
            "good_points",
            "improvement_points",
            "suggested_script",
          ],
          additionalProperties: false,
        },
      },
    },
    required: ["overall_comment", "strengths", "priorities", "items"],
    additionalProperties: false,
  };
}
