import Anthropic from "@anthropic-ai/sdk";
import type { AiEvaluationResult, CriteriaItem } from "@/lib/types";
import {
  SYSTEM_PROMPT,
  buildResponseSchema,
  buildUserPrompt,
  type PromptInput,
} from "./prompt";

// 既定モデル: 要件で「claude-sonnet 系を想定」とあるため sonnet-4-6 を既定とする。
// 環境変数 ANTHROPIC_MODEL で上書き可能。
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";

function getClient() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY が設定されていません");
  return new Anthropic({ apiKey });
}

// レスポンスを安全にパース。構造化出力に失敗した場合のフォールバックも含む。
function safeParse(
  text: string,
  items: CriteriaItem[],
): AiEvaluationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    // マークダウンのコードフェンスや前置きが混入した場合に最初の JSON を抽出
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        parsed = JSON.parse(match[0]);
      } catch {
        parsed = null;
      }
    }
  }

  const result = parsed as Partial<AiEvaluationResult> | null;
  if (!result || !Array.isArray(result.items)) {
    // 完全なフォールバック: 全項目を未採点の下書きとして返す
    return {
      overall_comment:
        "AI評価の自動生成に失敗しました。お手数ですが管理者が手動で評価してください。",
      strengths: [],
      priorities: [],
      items: items.map((it) => ({
        criteria_item_id: it.id,
        score: 0,
        good_points: "",
        improvement_points: "",
        suggested_script: "",
      })),
    };
  }

  return {
    overall_comment: result.overall_comment ?? "",
    strengths: result.strengths ?? [],
    priorities: result.priorities ?? [],
    items: result.items.map((x) => ({
      criteria_item_id: String(x.criteria_item_id ?? ""),
      score: Number(x.score ?? 0),
      good_points: String(x.good_points ?? ""),
      improvement_points: String(x.improvement_points ?? ""),
      suggested_script: String(x.suggested_script ?? ""),
    })),
  };
}

// AI 一次フィードバックを生成する。あくまで「下書き・叩き台」を返す。
export async function generateAiFeedback(
  input: PromptInput,
): Promise<AiEvaluationResult> {
  const client = getClient();
  const schema = buildResponseSchema(input.items);

  // 構造化出力（JSON スキーマ）でパース可能性を担保。sonnet-4-6 等でサポート。
  // SDK バージョンによっては output_config が型に無いため any 経由で渡す。
  const params = {
    model: MODEL,
    max_tokens: 8000,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildUserPrompt(input) }],
    output_config: {
      format: { type: "json_schema", schema },
    },
  };

  const response = await client.messages.create(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    params as any,
  );

  const textBlock = response.content.find((b) => b.type === "text");
  const text = textBlock && "text" in textBlock ? textBlock.text : "";
  return safeParse(text, input.items);
}
