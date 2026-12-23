import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, mkdirSync, readdirSync } from "node:fs";
import { once } from "node:events";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { parseEnv } from "node:util";
mkdirSync("tmp", { recursive: true });
const env = process.env;
const local = (() => {
  try {
    return parseEnv(readFileSync(".env", "utf8"));
  } catch {
    return {};
  }
})();
for (const file of readdirSync("dist", {
  recursive: true,
  withFileTypes: true,
})) {
  if (!file.isFile()) continue;
  const content = readFileSync(join(file.parentPath, file.name));
  for (const key of [
    "GEMINI_API_KEY",
    "XAI_API_KEY",
    "GROQ_API_KEY",
    "TEAM_ACCESS_CODE",
    "BLOB_READ_WRITE_TOKEN",
  ]) {
    for (const secret of [local[key], env[key]])
      if (secret && content.includes(secret))
        throw Error("Secret found in client distribution");
  }
}
console.log("Client secret scan passed");
Object.assign(env, {
  NODE_ENV: "production",
  VERCEL: "0",
  DAYBOOK_STORAGE: "local",
  TEAM_ACCESS_CODE: randomUUID(), // Old deployment variables must be harmless.
  ALLOW_DEMO: "1",
  DATA_DIR: mkdtempSync("tmp/staging-"),
  HOST: "127.0.0.1",
  PORT: "0",
  GROQ_API_KEY: "",
  XAI_API_KEY: "",
});
if (env.LIVE_GEMINI === "1")
  assert.ok(env.GEMINI_API_KEY, "Live mode needs GEMINI_API_KEY");
else env.GEMINI_API_KEY = "";
const { server } = await import("../server/main.ts");
try {
  if (!server.listening) await once(server, "listening");
  const base = (env.URL = "http://127.0.0.1:" + server.address().port + "/");
  const call = async (action, data = {}, cookie = "", origin = base) => {
    const res = await fetch(base + "api/" + action, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-diary": "1",
        cookie,
        origin,
      },
      body: typeof data === "string" ? data : JSON.stringify(data),
    });
    return {
      status: res.status,
      data: await res.json(),
      cookie: res.headers.get("set-cookie") || "",
      headers: res.headers,
    };
  };
  for (const route of [
    "",
    "faculty",
    "healthz",
    "api/healthz",
    "samples/supplier-bill.png",
  ]) {
    const res = await fetch(base + route);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.match(
      res.headers.get("content-security-policy"),
      /frame-ancestors 'none'/,
    );
  }
  const demo = await call("demo");
  assert.equal(demo.status, 200);
  const sample = demo.cookie.split(";")[0];
  const answer = await call(
    "ask",
    { text: "what were our sales till date", lang: "en" },
    sample,
  );
  assert.equal(answer.status, 200);
  assert.ok(answer.data.cards[0].totals.sales > 0);
  assert.match(answer.data.reply, /₹/);
  assert.equal(
    (await call("state", {}, "", "https://different.invalid")).status,
    403,
  );
  assert.equal((await call("preview")).status, 403);
  assert.equal((await call("scan", "{")).status, 400);
  assert.equal((await call("scan", { file: "x".repeat(7400000) })).status, 413);
  const owner = {
    owner: "QA",
    shop: "Staging",
    type: "Retail",
    login: randomUUID(),
    password: randomUUID(),
  };
  const reg = await call("register", owner);
  assert.equal(reg.status, 200);
  for (const prop of ["Secure", "HttpOnly", "SameSite=Strict"])
    assert.ok(reg.cookie.includes(prop));
  const cookie = reg.cookie.split(";")[0];
  assert.equal(
    (await call("scan", { file: "aW52YWxpZA==", type: "image/png" }, cookie))
      .data.error,
    "File",
  );
  const b = (
    await call("register", { ...owner, login: randomUUID() })
  ).cookie.split(";")[0];
  const preview = await call(
    "preview",
    { drafts: [{ kind: "expense", amount: 50, category: "Travel" }] },
    cookie,
  );
  assert.equal(preview.status, 200);
  const { token } = preview.data;
  assert.equal((await call("confirm", { token }, b)).status, 400);
  const results = await Promise.all(
    Array.from({ length: 5 }, () => call("confirm", { token }, cookie)),
  );
  assert.deepEqual(results.map((x) => x.data.length).sort(), [0, 0, 0, 0, 1]);
  assert.equal((await call("state", {}, b)).data.records.length, 0);
  await call("logout", {}, cookie);
  assert.equal((await call("state", {}, cookie)).data.guest, true);
  const signed = await call("login", owner);
  const state = await call("state", {}, signed.cookie.split(";")[0]);
  assert.equal(state.headers.get("cache-control"), "no-store");
  assert.equal(state.data.records.length, 1);
  console.log(
    "Production headers, health, open registration, sales to date, body limits, session isolation, concurrent confirmation and re-login passed",
  );
  if (env.BROWSER_CHECK === "1") {
    await import("./browser.mjs");
    await import("./accounts.mjs");
  }
} finally {
  server.close();
  server.closeAllConnections();
}
