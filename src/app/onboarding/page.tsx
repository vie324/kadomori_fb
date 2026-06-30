// プロフィール（public.users 行）未作成のユーザー向けフォールバック。
// 通常はサインアップ時のトリガで作成されるため、ここに到達するのは例外的なケース。
export default function OnboardingPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card max-w-md text-center">
        <h1 className="text-lg font-bold text-slate-900">
          アカウント設定が未完了です
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          所属店舗の設定が見つかりませんでした。店舗のオーナー・管理者に招待を依頼するか、
          再度ログインし直してください。
        </p>
        <form action="/auth/signout" method="post" className="mt-6">
          <button type="submit" className="btn-secondary w-full">
            ログアウト
          </button>
        </form>
      </div>
    </main>
  );
}
