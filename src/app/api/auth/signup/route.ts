import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// 店舗（org）とオーナーアカウントを作成する。
// service-role クライアントで org 作成 → ユーザー作成（メタデータに org_id/role を付与）。
// auth.users への INSERT トリガ（handle_new_user）が public.users 行を作る。
export async function POST(request: Request) {
  let body: {
    orgName?: string;
    name?: string;
    email?: string;
    password?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "不正なリクエストです" }, { status: 400 });
  }

  const { orgName, name, email, password } = body;
  if (!orgName || !name || !email || !password) {
    return NextResponse.json(
      { error: "必須項目が不足しています" },
      { status: 400 },
    );
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: "パスワードは8文字以上にしてください" },
      { status: 400 },
    );
  }

  const admin = createAdminClient();

  // 1. 店舗（テナント）作成
  const { data: org, error: orgError } = await admin
    .from("organizations")
    .insert({ name: orgName })
    .select()
    .single();

  if (orgError || !org) {
    return NextResponse.json(
      { error: "店舗の作成に失敗しました" },
      { status: 500 },
    );
  }

  // 2. オーナーユーザー作成（メタデータ経由でトリガが public.users を作成）
  const { error: userError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { org_id: org.id, role: "owner", name },
  });

  if (userError) {
    // ロールバック（org を削除）
    await admin.from("organizations").delete().eq("id", org.id);
    const message = userError.message?.includes("already")
      ? "このメールアドレスは既に登録されています"
      : "アカウントの作成に失敗しました";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
