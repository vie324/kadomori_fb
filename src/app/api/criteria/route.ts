import { NextResponse } from "next/server";
import { getSessionUser, isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { CriteriaType } from "@/lib/types";

interface ItemPayload {
  label: string;
  description?: string;
  max_score?: number;
  weight?: number;
  sort_order?: number;
}

interface CreateBody {
  type: CriteriaType;
  name: string;
  is_active?: boolean;
  items?: ItemPayload[];
  talk_reference?: {
    ideal_flow?: string;
    model_script?: string;
    key_phrases?: string[];
    ng_words?: string[];
  };
}

// 評価軸の新規作成（評価項目・トーク参考軸を含む）。管理者以上のみ。
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未認証です" }, { status: 401 });
  if (!isAdmin(user.role)) {
    return NextResponse.json({ error: "権限がありません" }, { status: 403 });
  }

  const body = (await request.json()) as CreateBody;
  if (!body.name || (body.type !== "counseling" && body.type !== "talk")) {
    return NextResponse.json({ error: "入力が不正です" }, { status: 400 });
  }

  const supabase = createClient();

  const { data: criteria, error } = await supabase
    .from("evaluation_criteria")
    .insert({
      org_id: user.org_id,
      type: body.type,
      name: body.name,
      version: 1,
      is_active: body.is_active ?? true,
      created_by: user.id,
    })
    .select()
    .single();

  if (error || !criteria) {
    return NextResponse.json({ error: "作成に失敗しました" }, { status: 500 });
  }

  if (body.items && body.items.length > 0) {
    await supabase.from("criteria_items").insert(
      body.items.map((it, i) => ({
        criteria_id: criteria.id,
        org_id: user.org_id,
        label: it.label,
        description: it.description ?? "",
        max_score: it.max_score ?? 5,
        weight: it.weight ?? 1,
        sort_order: it.sort_order ?? i,
      })),
    );
  }

  if (body.type === "talk" && body.talk_reference) {
    await supabase.from("talk_references").insert({
      criteria_id: criteria.id,
      org_id: user.org_id,
      ideal_flow: body.talk_reference.ideal_flow ?? "",
      model_script: body.talk_reference.model_script ?? "",
      key_phrases: body.talk_reference.key_phrases ?? [],
      ng_words: body.talk_reference.ng_words ?? [],
    });
  }

  return NextResponse.json({ id: criteria.id });
}
