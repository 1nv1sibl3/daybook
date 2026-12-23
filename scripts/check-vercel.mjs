import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const [target, ...options] = process.argv.slice(2);
assert.ok(target, "Provide the deployed HTTPS URL");
const { origin, protocol } = new URL(target);
assert.equal(protocol, "https:");
let cookie = "";

async function request(route, body) {
  const res = await fetch(origin + route, {
    redirect: "error",
    signal: AbortSignal.timeout(110000),
    ...(body && {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-diary": "1",
        origin,
        cookie,
      },
      body: JSON.stringify(body),
    }),
  });
  const data = await res.json().catch(() => null);
  assert.ok(data, route + " returned non-JSON, HTTP " + res.status);
  if (!res.ok) throw Error(route + " HTTP " + res.status + " " + data.error);
  if (res.headers.has("set-cookie")) {
    cookie = res.headers.get("set-cookie").split(";")[0];
  }
  return data;
}

const health = await request("/api/healthz");
console.log("Deployment", health);
assert.equal(health.ok, true);
assert.equal(health.storage, "blob");
assert.equal((await request("/healthz")).ok, true);
const guest = await request("/api/state", {});
assert.equal(guest.guest, true);
assert.ok(!guest.invite);
console.log("Health and guest API passed");

if (options.includes("--demo")) {
  assert.ok(guest.demo, "Demo disabled");
  await request("/api/demo", {});
  assert.ok(cookie.startsWith("diary="));
  try {
    const state = await request("/api/state", {});
    assert.equal(state.user.demo, 1);
    assert.deepEqual(state.voice, health.speech);
    const sales = state.records
      .filter(
        (e) =>
          (e.ref ? e.category : e.kind) === "sale" && e.date <= state.today,
      )
      .reduce((total, e) => total + e.total, 0);
    const answer = await request("/api/ask", {
      lang: "en",
      text: "what were our sales till date",
    });
    assert.ok(sales > 0);
    assert.equal(answer.cards[0].totals.sales, sales);
    console.log("Sales reconciled", answer.reply);
    const { token } = await request("/api/preview", {
      drafts: [{ kind: "expense", category: "Deployment check", amount: 1 }],
    });
    const [saved] = await request("/api/confirm", { token });
    const reload = await request("/api/state", {});
    assert.equal(reload.records.length, state.records.length + 1);
    assert.ok(
      reload.records.some(
        (e) =>
          e.id === saved.entry.id &&
          e.category === "Deployment check" &&
          e.total === 100,
      ),
    );
    console.log("Demo write and independent Blob read passed");
    if (options.includes("--gemini")) {
      const chat = await request("/api/ask", {
        lang: "en",
        text: "What were our sales today?",
      });
      assert.ok(chat.cards.length);
      console.log("Gemini tool call passed");
    }
    const audioPath = options.find((x) => x.startsWith("--audio="))?.slice(8);
    if (audioPath) {
      const audio = readFileSync(audioPath).toString("base64");
      const transcript = await request("/api/speech", { audio, lang: "en" });
      assert.ok(transcript.text?.trim());
      const expected = options.find((x) => x.startsWith("--expect="))?.slice(9);
      if (expected) assert.equal(transcript.text.trim(), expected);
      console.log(expected ? "Transcript matched" : "Transcription returned text");
    }
  } finally {
    await request("/api/logout", {});
  }
}
