import { requireAdmin } from "@/lib/auth";
import { CriteriaForm } from "@/components/CriteriaForm";
import type { CriteriaType } from "@/lib/types";

export default async function NewCriteriaPage({
  searchParams,
}: {
  searchParams: { type?: string };
}) {
  await requireAdmin();
  const type: CriteriaType =
    searchParams.type === "talk" ? "talk" : "counseling";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">
        評価軸を新規作成（
        {type === "counseling" ? "カウンセリング" : "トーク"}）
      </h1>
      <CriteriaForm
        initial={{
          type,
          name: "",
          is_active: true,
          items: [],
          talk_reference: {
            ideal_flow: "",
            model_script: "",
            key_phrases: "",
            ng_words: "",
          },
        }}
      />
    </div>
  );
}
