import OpenAI from "openai";

// OpenAI Whisper API による文字起こし。
// 音声 Blob を受け取り、生テキストを返す。録音精度が低い前提のため、
// 結果は管理者が手動修正できる（transcripts.edited_text）。

const WHISPER_MODEL = process.env.WHISPER_MODEL || "whisper-1";

function getClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY が設定されていません");
  return new OpenAI({ apiKey });
}

export async function transcribeAudio(
  audio: Blob,
  filename: string,
): Promise<string> {
  const client = getClient();

  // OpenAI SDK は File 互換オブジェクトを要求する。
  const file = new File([audio], filename, {
    type: audio.type || "audio/mpeg",
  });

  const result = await client.audio.transcriptions.create({
    file,
    model: WHISPER_MODEL,
    language: "ja",
    response_format: "text",
  });

  // response_format: "text" の場合は文字列が返る
  return typeof result === "string" ? result : (result as { text: string }).text;
}
