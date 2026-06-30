import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { CriteriaType } from "@/lib/types";

const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "recordings";
const ALLOWED = ["mp3", "m4a", "wav"];

// 録音アップロード: multipart/form-data（audio, type, title）を受け取り、
// Storage へ保存 → recordings 行を作成。RLS により自店舗・自分の範囲に限定される。
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "未認証です" }, { status: 401 });
  }

  const form = await request.formData();
  const file = form.get("audio");
  const type = form.get("type") as CriteriaType | null;
  const title = (form.get("title") as string) || "";

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "音声ファイルが必要です" },
      { status: 400 },
    );
  }
  if (type !== "counseling" && type !== "talk") {
    return NextResponse.json({ error: "種別が不正です" }, { status: 400 });
  }

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED.includes(ext)) {
    return NextResponse.json(
      { error: "対応形式は mp3 / m4a / wav です" },
      { status: 400 },
    );
  }

  const supabase = createClient();

  // recordings 行を先に作成（id を採番してパスに使う）
  const { data: recording, error: insertError } = await supabase
    .from("recordings")
    .insert({
      org_id: user.org_id,
      staff_id: user.id,
      type,
      title,
      audio_path: "pending",
      status: "uploaded",
    })
    .select()
    .single();

  if (insertError || !recording) {
    return NextResponse.json(
      { error: "録音レコードの作成に失敗しました" },
      { status: 500 },
    );
  }

  // パス規約: {org_id}/{staff_id}/{recording_id}.{ext}
  const path = `${user.org_id}/${user.id}/${recording.id}.${ext}`;
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, {
      contentType: file.type || "audio/mpeg",
      upsert: true,
    });

  if (uploadError) {
    await supabase.from("recordings").delete().eq("id", recording.id);
    return NextResponse.json(
      { error: "ファイルのアップロードに失敗しました" },
      { status: 500 },
    );
  }

  await supabase
    .from("recordings")
    .update({ audio_path: path })
    .eq("id", recording.id);

  return NextResponse.json({ id: recording.id });
}
