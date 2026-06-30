import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { transcribeAudio } from "@/lib/ai/transcribe";

const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "recordings";

// 文字起こしジョブ: 録音音声を Whisper で文字起こしし transcripts に保存。
// アップロード直後にクライアントから呼ばれる想定（非同期処理の単純化版）。
export async function POST(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "未認証です" }, { status: 401 });

  const supabase = createClient();

  const { data: recording, error } = await supabase
    .from("recordings")
    .select("*")
    .eq("id", params.id)
    .single();

  if (error || !recording) {
    return NextResponse.json({ error: "録音が見つかりません" }, { status: 404 });
  }

  await supabase
    .from("recordings")
    .update({ status: "transcribing" })
    .eq("id", recording.id);

  // 文字起こし行を pending で確保
  await supabase.from("transcripts").upsert(
    {
      recording_id: recording.id,
      org_id: recording.org_id,
      status: "processing",
    },
    { onConflict: "recording_id" },
  );

  try {
    const { data: blob, error: dlError } = await supabase.storage
      .from(BUCKET)
      .download(recording.audio_path);

    if (dlError || !blob) throw new Error("音声のダウンロードに失敗しました");

    const text = await transcribeAudio(
      blob,
      recording.audio_path.split("/").pop() || "audio.mp3",
    );

    await supabase
      .from("transcripts")
      .update({ raw_text: text, status: "ready" })
      .eq("recording_id", recording.id);

    await supabase
      .from("recordings")
      .update({ status: "transcribed", error: null })
      .eq("id", recording.id);

    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "文字起こしに失敗しました";
    await supabase
      .from("transcripts")
      .update({ status: "failed" })
      .eq("recording_id", recording.id);
    await supabase
      .from("recordings")
      .update({ status: "failed", error: message })
      .eq("id", recording.id);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
