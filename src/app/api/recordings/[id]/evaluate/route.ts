import { NextResponse } from "next/server";
import { getSessionUser, isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { generateAiFeedback } from "@/lib/ai/anthropic";
import type { CriteriaItem, TalkReference, Transcript } from "@/lib/types";

// AI 一次フィードバック生成: 文字起こし + 該当評価軸を Claude へ渡し、
// evaluation（ai_draft）と項目別スコアを作成する。管理者以上のみ。
export async function POST(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未認証です" }, { status: 401 });
  if (!isAdmin(user.role)) {
    return NextResponse.json({ error: "権限がありません" }, { status: 403 });
  }

  const supabase = createClient();

  const { data: recording } = await supabase
    .from("recordings")
    .select("*")
    .eq("id", params.id)
    .single();
  if (!recording) {
    return NextResponse.json({ error: "録音が見つかりません" }, { status: 404 });
  }

  const { data: transcript } = await supabase
    .from("transcripts")
    .select("*")
    .eq("recording_id", recording.id)
    .single<Transcript>();
  if (!transcript) {
    return NextResponse.json(
      { error: "先に文字起こしを完了してください" },
      { status: 400 },
    );
  }

  // 録音種別に一致する有効な評価軸（最新版）を取得
  const { data: criteria } = await supabase
    .from("evaluation_criteria")
    .select("*")
    .eq("type", recording.type)
    .eq("is_active", true)
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!criteria) {
    return NextResponse.json(
      { error: "有効な評価軸が登録されていません。先に評価軸を作成してください。" },
      { status: 400 },
    );
  }

  const { data: items } = await supabase
    .from("criteria_items")
    .select("*")
    .eq("criteria_id", criteria.id)
    .order("sort_order");

  const itemList = (items ?? []) as CriteriaItem[];
  if (itemList.length === 0) {
    return NextResponse.json(
      { error: "評価軸に評価項目がありません" },
      { status: 400 },
    );
  }

  const { data: talkRef } = await supabase
    .from("talk_references")
    .select("*")
    .eq("criteria_id", criteria.id)
    .maybeSingle<TalkReference>();

  const transcriptText = transcript.edited_text || transcript.raw_text;

  // Claude で AI 一次フィードバックを生成
  const ai = await generateAiFeedback({
    criteriaType: recording.type,
    criteriaName: criteria.name,
    items: itemList,
    talkReference: talkRef ?? null,
    transcriptText,
    speakerLabels: transcript.speaker_labels ?? [],
  });

  // AI スコアから加重合計（100点換算）を計算
  const byItem = new Map(ai.items.map((x) => [x.criteria_item_id, x]));
  let weighted = 0;
  let maxWeighted = 0;
  for (const it of itemList) {
    const r = byItem.get(it.id);
    const score = r ? r.score : 0;
    weighted += score * Number(it.weight);
    maxWeighted += it.max_score * Number(it.weight);
  }
  const totalScore =
    maxWeighted > 0 ? Math.round((weighted / maxWeighted) * 1000) / 10 : null;

  // evaluation 作成
  const { data: evaluation, error: evalError } = await supabase
    .from("evaluations")
    .insert({
      org_id: recording.org_id,
      recording_id: recording.id,
      criteria_id: criteria.id,
      status: "ai_draft",
      ai_feedback: {
        overall_comment: ai.overall_comment,
        strengths: ai.strengths,
        priorities: ai.priorities,
      },
      admin_feedback: {},
      total_score: totalScore,
    })
    .select()
    .single();

  if (evalError || !evaluation) {
    return NextResponse.json(
      { error: "評価の作成に失敗しました" },
      { status: 500 },
    );
  }

  // 項目別スコア作成（AI 値をプリセット、admin 値は未入力）
  const rows = itemList.map((it) => {
    const r = byItem.get(it.id);
    return {
      evaluation_id: evaluation.id,
      org_id: recording.org_id,
      criteria_item_id: it.id,
      ai_score: r ? r.score : null,
      ai_comment: r ? r.good_points : "",
      ai_good_points: r ? r.good_points : "",
      ai_improvement_points: r ? r.improvement_points : "",
      ai_suggested_script: r ? r.suggested_script : "",
      admin_action: "pending" as const,
    };
  });
  await supabase.from("evaluation_item_scores").insert(rows);

  return NextResponse.json({ id: evaluation.id });
}
