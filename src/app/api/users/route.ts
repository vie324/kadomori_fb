import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/lib/types";

// 店舗メンバー（スタッフ/管理者）の作成。オーナーのみ。
// service-role でユーザー作成し、メタデータの org_id でテナントに所属させる。
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未認証です" }, { status: 401 });
  if (user.role !== "owner") {
    return NextResponse.json({ error: "権限がありません" }, { status: 403 });
  }

  const body = (await request.json()) as {
    email?: string;
    password?: string;
    name?: string;
    role?: UserRole;
  };
  const { email, password, name } = body;
  const role: UserRole = body.role === "admin" ? "admin" : "staff";

  if (!email || !password || !name) {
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
  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { org_id: user.org_id, role, name },
  });

  if (error) {
    const message = error.message?.includes("already")
      ? "このメールアドレスは既に登録されています"
      : "アカウントの作成に失敗しました";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

// ロール変更。オーナーのみ。自店舗ユーザーのみ対象。
export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未認証です" }, { status: 401 });
  if (user.role !== "owner") {
    return NextResponse.json({ error: "権限がありません" }, { status: 403 });
  }

  const body = (await request.json()) as { id?: string; role?: UserRole };
  if (!body.id || !body.role) {
    return NextResponse.json({ error: "入力が不正です" }, { status: 400 });
  }

  const admin = createAdminClient();
  // 対象が自店舗のユーザーか確認
  const { data: target } = await admin
    .from("users")
    .select("id, org_id")
    .eq("id", body.id)
    .single();
  if (!target || target.org_id !== user.org_id) {
    return NextResponse.json({ error: "対象が見つかりません" }, { status: 404 });
  }

  await admin.from("users").update({ role: body.role }).eq("id", body.id);
  // メタデータも同期（次回トークン更新時の整合性確保）
  await admin.auth.admin.updateUserById(body.id, {
    user_metadata: { org_id: user.org_id, role: body.role },
  });

  return NextResponse.json({ ok: true });
}
