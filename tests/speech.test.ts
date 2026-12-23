import { test } from "node:test";
import assert from "node:assert/strict";
import { speechStatus, speech } from "../server/speech.ts";

const audio = Buffer.from("1a45dfa3", "hex").toString("base64");
const input = { audio, lang: "mr" };
const key = crypto.randomUUID();

test("missing Whisper credentials and unsupported models never send audio", async () => {
  for (const env of [
    {},
    { XAI_API_KEY: "gsk_" + key },
    { GROQ_API_KEY: "  " },
    { GROQ_API_KEY: key, STT_MODEL: "unknown" },
  ]) {
    assert.ok(["browser", "invalid"].includes(speechStatus(env).provider));
    await assert.rejects(
      speech(input, env, async () => assert.fail("Unexpected request")),
      /Voice|Speechconfig/,
    );
  }
});

test("Groq uses Turbo by default and supports full Whisper with automatic detection", async () => {
  for (const auto of [false, true]) {
    const credential = "gsk_" + key;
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

test("xAI credentials, including the legacy variable, go only to Grok with the file last", async () => {
  const credential = "xai-" + key;
  for (const env of [
    { XAI_API_KEY: credential },
    { GROQ_API_KEY: credential, STT_MODEL: "whisper-large-v3-turbo" },
  ]) {
    assert.deepEqual(speechStatus(env), {
      provider: "xai",
      model: "grok-voice-transcribe-2.0",
    });
    const result = await speech(
      {
        lang: "hi",
        audio: Buffer.from("00000020667479706d703432", "hex").toString(
          "base64",
        ),
      },
      env,
      async (url, init) => {
        assert.equal(url, "https://api.x.ai/v1/stt");
        assert.equal(
          new Headers(init?.headers).get("authorization"),
          "Bearer " + credential,
        );
        const form = init?.body as FormData;
        assert.deepEqual([...form.keys()], ["model", "language", "file"]);
        assert.equal(form.get("language"), "hi");
        assert.equal((form.get("file") as File).type, "audio/mp4");
        return Response.json({ text: "बिक्री", language: "hi" });
      },
    );
    assert.equal(result.text, "बिक्री");
  }
  assert.equal(
    speechStatus({ XAI_API_KEY: credential, GROQ_API_KEY: "gsk_" + key })
      .provider,
    "groq",
  );
});

test("bad audio and provider failures have distinct safe error codes", async () => {
  await assert.rejects(
    speech(input, { XAI_API_KEY: "xai-" + key }, async () =>
      Response.json(
        { error: "team has reached its monthly spending limit" },
        { status: 403 },
      ),
    ),
    { message: "Speechquota" },
  );
  const env = { GROQ_API_KEY: "gsk_" + key };
  await assert.rejects(
    speech({ ...input, audio: "AA==" }, env, async () => assert.fail()),
    /Speechfile/,
  );
  for (const [status, code] of [
    [401, "Speechkey"],
    [403, "Speechkey"],
    [429, "Speechquota"],
    [503, "Speechservice"],
  ] as const) {
    await assert.rejects(
      speech(
        input,
        env,
        async () => new Response("private provider details", { status }),
      ),
      { message: code },
    );
  }
});
