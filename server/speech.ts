import { z } from "zod";
import { check } from "./book.ts";

export function groqSettings(env: NodeJS.ProcessEnv = process.env) {
  const key = env.GROQ_API_KEY?.trim();
  const model = env.STT_MODEL?.trim() || "whisper-large-v3-turbo";
  if (!key?.startsWith("gsk_") || key.length === 4) return;
  if (model !== "whisper-large-v3-turbo" && model !== "whisper-large-v3")
    return;
  return { key, model };
}

export async function speech(
  body: unknown,
  env: NodeJS.ProcessEnv = process.env,
  send: typeof fetch = fetch,
) {
  const settings = groqSettings(env);
  check(settings, "Voice");
  const input = z
    .object({
      audio: z.string().max(4000000),
      lang: z.enum(["en", "hi", "mr"]),
      auto: z.boolean().optional(),
    })
    .parse(body);
  const audio = Buffer.from(input.audio, "base64");
  check(
    audio.length < 3000000 &&
      audio.subarray(0, 4).toString("hex") === "1a45dfa3",
    "File",
  );
  const form = new FormData();
  form.append("model", settings.model);
  if (!input.auto) form.append("language", input.lang);
  form.append("response_format", "verbose_json");
  form.append(
    "file",
    new Blob([new Uint8Array(audio)], { type: "audio/webm" }),
    "speech.webm",
  );
  const res = await send(
    "https://api.groq.com/openai/v1/audio/transcriptions",
    {
      method: "POST",
      headers: { Authorization: "Bearer " + settings.key },
      body: form,
      redirect: "error",
      signal: AbortSignal.timeout(24000),
    },
  );
  check(res.status !== 429, "Quota");
  check(res.ok, "Provider");
  const json = await res.json();
  check(typeof json.text === "string", "Provider");
  return { text: json.text, language: json.language };
}
