import { NextResponse } from "next/server";
import { getSessionUser, isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { AdminAction, CriteriaItem, FeedbackSummary } from "@/lib/types";

interface ItemUpdate {
  id: string; // evaluation_item_scores.id
  admin_score?: number | null;
  admin_comment?: string;
  admin_action?: AdminAction;
}

interface PatchBody {
  admin_feedback?: FeedbackSummary;
  items?: ItemUpdate[];
  approve?: boolean; // true で承認（スタッフへ公開）
}

// 管理者による最終フィードバック: 項目別の admin_score / admin_comment / 採否を保存し、
// approve=true で承認（status=approved）してスタッフへ公開する。
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未認証です" }, { status: 401 });
  if (!isAdmin(user.role)) {
    return NextResponse.json({ error: "権限がありません" }, { status: 403 });
  }

  const body = (await request.json()) as PatchBody;
  const supabase = createClient();

  // 項目別スコアを更新
  if (Array.isArray(body.items)) {
    for (const item of body.items) {
      const update: Record<string, unknown> = {};
      if (item.admin_score !== undefined) update.admin_score = item.admin_score;
      if (item.admin_comment !== undefined)
        update.admin_comment = item.admin_comment;
      if (item.admin_action !== undefined)
        update.admin_action = item.admin_action;
      if (Object.keys(update).length > 0) {
        await supabase
          .from("evaluation_item_scores")
          .update(update)
          .eq("id", item.id)
          .eq("evaluation_id", params.id);
      }
    }
  }

  // 評価サマリ・ステータス更新
  const evalUpdate: Record<string, unknown> = { status: "admin_review" };
  if (body.admin_feedback) evalUpdate.admin_feedback = body.admin_feedback;

  if (body.approve) {
    evalUpdate.status = "approved";
    evalUpdate.reviewed_by = user.id;
    evalUpdate.approved_at = new Date().toISOString();

    // 承認時に admin_score を用いて total_score を再計算
    const recalculated = await recalcTotalScore(supabase, params.id);
    if (recalculated !== null) evalUpdate.total_score = recalculated;
  }

  const { error } = await supabase
    .from("evaluations")
    .update(evalUpdate)
    .eq("id", params.id);

  if (error) {
    return NextResponse.json({ error: "保存に失敗しました" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

// 管理者スコア（未入力の項目は AI スコアで補完）で 100 点換算の総合点を再計算。
async function recalcTotalScore(
  supabase: ReturnType<typeof createClient>,
  evaluationId: string,
): Promise<number | null> {
  const { data: scores } = await supabase
    .from("evaluation_item_scores")
    .select("criteria_item_id, ai_score, admin_score")
    .eq("evaluation_id", evaluationId);
  if (!scores || scores.length === 0) return null;

  const ids = scores.map((s) => s.criteria_item_id);
  const { data: items } = await supabase
    .from("criteria_items")
    .select("id, max_score, weight")
    .in("id", ids);
  if (!items) return null;

  const itemMap = new Map(
    (items as Pick<CriteriaItem, "id" | "max_score" | "weight">[]).map((i) => [
      i.id,
      i,
    ]),
  );

  let weighted = 0;
  let maxWeighted = 0;
  for (const s of scores) {
    const it = itemMap.get(s.criteria_item_id);
    if (!it) continue;
    const score = s.admin_score ?? s.ai_score ?? 0;
    weighted += Number(score) * Number(it.weight);
    maxWeighted += it.max_score * Number(it.weight);
  }
  return maxWeighted > 0
    ? Math.round((weighted / maxWeighted) * 1000) / 10
    : null;
}
