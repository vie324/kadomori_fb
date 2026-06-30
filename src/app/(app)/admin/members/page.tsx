import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { MemberManager } from "@/components/MemberManager";
import type { AppUser } from "@/lib/types";

export default async function MembersPage() {
  const user = await requireUser();
  if (user.role !== "owner") redirect("/dashboard");

  const supabase = createClient();
  const { data } = await supabase
    .from("users")
    .select("*")
    .order("created_at");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">メンバー管理</h1>
        <p className="mt-1 text-sm text-slate-600">
          スタッフ・管理者の追加とロール変更ができます（オーナー専用）。
        </p>
      </div>
      <MemberManager
        members={(data ?? []) as AppUser[]}
        currentUserId={user.id}
      />
    </div>
  );
}
