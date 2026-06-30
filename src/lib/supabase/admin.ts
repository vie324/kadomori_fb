import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// service-role クライアント（RLS をバイパス）。
// サーバー側の信頼できる処理（サインアップ時のテナント作成、非同期ジョブ等）でのみ使用。
// 絶対にクライアントへ公開しないこと。
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY / NEXT_PUBLIC_SUPABASE_URL が設定されていません",
    );
  }
  return createSupabaseClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
