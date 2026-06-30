import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { AppUser } from "@/lib/types";

// 現在ログイン中のユーザーとプロフィールを取得。未認証なら /login へ。
export async function requireUser(): Promise<AppUser> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .single();

  // プロフィール未作成（オンボーディング未完了）
  if (!profile) redirect("/onboarding");

  return profile as AppUser;
}

// 管理者以上のみ許可。スタッフはダッシュボードへ戻す。
export async function requireAdmin(): Promise<AppUser> {
  const profile = await requireUser();
  if (profile.role !== "admin" && profile.role !== "owner") {
    redirect("/dashboard");
  }
  return profile;
}

export function isAdmin(role: string): boolean {
  return role === "admin" || role === "owner";
}

// Route Handler 用: 認証済みプロフィールを返す。未認証/未設定なら null。
export async function getSessionUser(): Promise<AppUser | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .single();

  return (profile as AppUser) ?? null;
}
