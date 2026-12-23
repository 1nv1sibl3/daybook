import { z } from "zod";
import { check } from "./book.ts";

function settings(env: NodeJS.ProcessEnv) {
  const groq = env.GROQ_API_KEY?.trim();
  const model = env.STT_MODEL?.trim() || "whisper-large-v3-turbo";
  const legacy = groq?.startsWith("xai-");
  if (groq && !legacy) {
    if (model !== "whisper-large-v3-turbo" && model !== "whisper-large-v3")
      return { provider: "invalid" } as const;
    return { provider: "groq", key: groq, model } as const;
  }
  // Older installations put xAI credentials in the Groq variable.
  const xai = env.XAI_API_KEY?.trim() || (legacy ? groq : undefined);
  if (!xai) return { provider: "browser" } as const;
  if (xai.startsWith("gsk_")) return { provider: "invalid" } as const;
  return {
    provider: "xai",
    key: xai,
    model: "grok-voice-transcribe-2.0",
  } as const;
}

export function speechStatus(env: NodeJS.ProcessEnv = process.env) {
  const { provider, model } = settings(env);
  return { provider, model };
}

export async function speech(
  body: unknown,
  env: NodeJS.ProcessEnv = process.env,
  send: typeof fetch = fetch,
) {
  const config = settings(env);
  check(config.provider !== "invalid", "Speechconfig");
  check(config.provider !== "browser", "Voice");
  const input = z
    .object({
      audio: z.string().max(4000000),
      lang: z.enum(["en", "hi", "mr"]),
      auto: z.boolean().optional(),
    })
    .parse(body);
  const audio = Buffer.from(input.audio, "base64");
  const head = audio.subarray(0, 12).toString("hex");
  const format = head.startsWith("1a45dfa3")
    ? "webm"
    : head.slice(8, 16) === "66747970"
      ? "mp4"
      : head.startsWith("4f676753")
        ? "ogg"
        : undefined;
  check(format && audio.length < 3000000, "Speechfile");
  const groq = config.provider === "groq";
  const form = new FormData();
  form.append("model", config.model);
  // Grok does not list a Marathi language hint. Let it detect the language.
  if (!input.auto && (groq || input.lang !== "mr"))
    form.append("language", input.lang);
  if (groq) form.append("response_format", "verbose_json");
  form.append(
    "file",
    new Blob([new Uint8Array(audio)], { type: "audio/" + format }),
    "speech." + format,
  );
  const res = await send(
    groq
      ? "https://api.groq.com/openai/v1/audio/transcriptions"
      : "https://api.x.ai/v1/stt",
    {
      method: "POST",
      headers: { Authorization: "Bearer " + config.key },
      body: form,
      redirect: "error",
      signal: AbortSignal.timeout(24000),
    },
  ).catch(() => {
    throw Error("Speechservice");
  });
  if (!groq && res.status === 403) {
    const reason = await res.json().catch(() => null);
    check(!/credits|spending limit/i.test(reason?.error ?? ""), "Speechquota");
  }
  check(res.status !== 429 && res.status !== 402, "Speechquota");
  check(res.status !== 401 && res.status !== 403, "Speechkey");
  check(res.ok, "Speechservice");
  const json = await res.json().catch(() => null);
  check(typeof json?.text === "string", "Speechservice");
  return { text: json.text.trim(), language: json.language };
}
