import { NextResponse } from "next/server";
import { getSessionUser, isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

interface ItemPayload {
  id?: string;
  label: string;
  description?: string;
  max_score?: number;
  weight?: number;
  sort_order?: number;
}

interface UpdateBody {
  name?: string;
  is_active?: boolean;
  items?: ItemPayload[];
  talk_reference?: {
    ideal_flow?: string;
    model_script?: string;
    key_phrases?: string[];
    ng_words?: string[];
  };
}

// 評価軸の更新。既存項目は id 指定で更新、新規は挿入、payload に無いものは削除。
export async function PUT(
  request: Request,
  { params }: { params: { id: string } },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未認証です" }, { status: 401 });
  if (!isAdmin(user.role)) {
    return NextResponse.json({ error: "権限がありません" }, { status: 403 });
  }

  const body = (await request.json()) as UpdateBody;
  const supabase = createClient();

  const { data: criteria } = await supabase
    .from("evaluation_criteria")
    .select("*")
    .eq("id", params.id)
    .single();
  if (!criteria) {
    return NextResponse.json({ error: "評価軸が見つかりません" }, { status: 404 });
  }

  const critUpdate: Record<string, unknown> = {};
  if (body.name !== undefined) critUpdate.name = body.name;
  if (body.is_active !== undefined) critUpdate.is_active = body.is_active;
  if (Object.keys(critUpdate).length > 0) {
    await supabase
      .from("evaluation_criteria")
      .update(critUpdate)
      .eq("id", params.id);
  }

  if (Array.isArray(body.items)) {
    const { data: existing } = await supabase
      .from("criteria_items")
      .select("id")
      .eq("criteria_id", params.id);
    const existingIds = new Set((existing ?? []).map((e) => e.id));
    const keepIds = new Set(
      body.items.filter((i) => i.id).map((i) => i.id as string),
    );

    // 削除（評価で使われている項目を消すと関連スコアも消えるため注意）
    const toDelete = [...existingIds].filter((id) => !keepIds.has(id));
    if (toDelete.length > 0) {
      await supabase.from("criteria_items").delete().in("id", toDelete);
    }

    for (let i = 0; i < body.items.length; i++) {
      const it = body.items[i];
      const row = {
        criteria_id: params.id,
        org_id: user.org_id,
        label: it.label,
        description: it.description ?? "",
        max_score: it.max_score ?? 5,
        weight: it.weight ?? 1,
        sort_order: it.sort_order ?? i,
      };
      if (it.id && existingIds.has(it.id)) {
        await supabase.from("criteria_items").update(row).eq("id", it.id);
      } else {
        await supabase.from("criteria_items").insert(row);
      }
    }
  }

  if (body.talk_reference) {
    await supabase.from("talk_references").upsert(
      {
        criteria_id: params.id,
        org_id: user.org_id,
        ideal_flow: body.talk_reference.ideal_flow ?? "",
        model_script: body.talk_reference.model_script ?? "",
        key_phrases: body.talk_reference.key_phrases ?? [],
        ng_words: body.talk_reference.ng_words ?? [],
      },
      { onConflict: "criteria_id" },
    );
  }

  return NextResponse.json({ ok: true });
}

// 評価軸の削除（関連項目・参考軸は cascade）。過去の評価が参照している場合は restrict。
export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未認証です" }, { status: 401 });
  if (!isAdmin(user.role)) {
    return NextResponse.json({ error: "権限がありません" }, { status: 403 });
  }

  const supabase = createClient();
  const { error } = await supabase
    .from("evaluation_criteria")
    .delete()
    .eq("id", params.id);

  if (error) {
    return NextResponse.json(
      { error: "削除できません。過去の評価で使用されている可能性があります。" },
      { status: 409 },
    );
  }
  return NextResponse.json({ ok: true });
}
