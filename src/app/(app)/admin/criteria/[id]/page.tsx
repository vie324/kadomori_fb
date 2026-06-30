import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CriteriaForm } from "@/components/CriteriaForm";
import { DeleteCriteriaButton } from "@/components/DeleteCriteriaButton";
import type {
  CriteriaItem,
  EvaluationCriteria,
  TalkReference,
} from "@/lib/types";

export default async function EditCriteriaPage({
  params,
}: {
  params: { id: string };
}) {
  await requireAdmin();
  const supabase = createClient();

  const { data: criteria } = await supabase
    .from("evaluation_criteria")
    .select("*")
    .eq("id", params.id)
    .single<EvaluationCriteria>();
  if (!criteria) notFound();

  const { data: items } = await supabase
    .from("criteria_items")
    .select("*")
    .eq("criteria_id", criteria.id)
    .order("sort_order");

  const { data: talkRef } = await supabase
    .from("talk_references")
    .select("*")
    .eq("criteria_id", criteria.id)
    .maybeSingle<TalkReference>();

  const itemDrafts = ((items ?? []) as CriteriaItem[]).map((it) => ({
    id: it.id,
    label: it.label,
    description: it.description,
    max_score: it.max_score,
    weight: Number(it.weight),
  }));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">評価軸を編集</h1>
        <DeleteCriteriaButton id={criteria.id} />
      </div>
      <CriteriaForm
        initial={{
          id: criteria.id,
          type: criteria.type,
          name: criteria.name,
          is_active: criteria.is_active,
          items: itemDrafts,
          talk_reference: {
            ideal_flow: talkRef?.ideal_flow ?? "",
            model_script: talkRef?.model_script ?? "",
            key_phrases: (talkRef?.key_phrases ?? []).join("\n"),
            ng_words: (talkRef?.ng_words ?? []).join("\n"),
          },
        }}
      />
    </div>
  );
}
