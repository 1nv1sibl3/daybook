import { test } from "node:test";
import assert from "node:assert/strict";
import { groqSettings, speech } from "../server/speech.ts";

const audio = Buffer.from("1a45dfa3", "hex").toString("base64");
const input = { audio, lang: "mr" };
const key = crypto.randomUUID();

test("missing Whisper credentials and unsupported models never send audio", async () => {
  for (const env of [
    {},
    { XAI_API_KEY: "unused" },
    { GROQ_API_KEY: "  " },
    { GROQ_API_KEY: key, STT_MODEL: "unknown" },
  ]) {
    assert.equal(groqSettings(env), undefined);
    await assert.rejects(
      speech(input, env, async () => assert.fail("Unexpected request")),
      /Voice/,
    );
  }
});

test("Groq uses Turbo by default and supports full Whisper with automatic detection", async () => {
  for (const auto of [false, true]) {
    const credential = (auto ? "gsk_" : "xai-") + key;
    const STT_MODEL = auto ? "whisper-large-v3" : undefined;
    const transcript = { text: "साखर", language: "marathi" };
    const result = await speech(
      { ...input, auto },
      { GROQ_API_KEY: credential, STT_MODEL },
      async (url, init) => {
        assert.equal(
          url,
          "https://api.groq.com/openai/v1/audio/transcriptions",
        );
        assert.equal(
          new Headers(init?.headers).get("authorization"),
          "Bearer " + credential,
        );
        const form = init?.body as FormData;
        assert.equal(form.get("model"), STT_MODEL ?? "whisper-large-v3-turbo");
        assert.equal(form.get("language"), auto ? null : "mr");
        assert.equal((form.get("file") as File).type, "audio/webm");
        return Response.json(transcript);
      },
    );
    assert.deepEqual(result, transcript);
  }
});
