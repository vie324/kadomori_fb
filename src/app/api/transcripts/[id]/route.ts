import { NextResponse } from "next/server";
import { getSessionUser, isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { SpeakerSegment } from "@/lib/types";

// 文字起こしの手動修正（管理者以上）: edited_text / speaker_labels を保存。
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未認証です" }, { status: 401 });
  if (!isAdmin(user.role)) {
    return NextResponse.json({ error: "権限がありません" }, { status: 403 });
  }

  const body = (await request.json()) as {
    edited_text?: string;
    speaker_labels?: SpeakerSegment[];
  };

  const update: Record<string, unknown> = { status: "edited" };
  if (typeof body.edited_text === "string") update.edited_text = body.edited_text;
  if (Array.isArray(body.speaker_labels))
    update.speaker_labels = body.speaker_labels;

  const supabase = createClient();
  const { error } = await supabase
    .from("transcripts")
    .update(update)
    .eq("id", params.id);

  if (error) {
    return NextResponse.json({ error: "保存に失敗しました" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
