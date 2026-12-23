import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";

test("hosted startup requires storage and accepts Blob OIDC or a read-write token", async () => {
  // This test runs in its own test process. Only guest state reads are made
  // with placeholder credentials, so the SDK never contacts a real store.
  process.env.VERCEL = "1";
  delete process.env.BLOB_STORE_ID;
  delete process.env.BLOB_READ_WRITE_TOKEN;
  process.env.TEAM_ACCESS_CODE = crypto.randomUUID();
  const { default: app } = await import("../api/[action].ts");
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const url = "http://127.0.0.1:" + address.port + "/api/";
    const state = () =>
      fetch(url + "state", {
        method: "POST",
        headers: { "content-type": "application/json", "x-diary": "1" },
        body: "{}",
      });
    const health = await fetch(url + "healthz");
    assert.equal(health.status, 503);
    assert.deepEqual(await health.json(), { ok: false, error: "Blob" });
    assert.deepEqual(await (await state()).json(), { error: "Blob" });
    process.env.BLOB_STORE_ID = "store_example";
    const guest = await state();
    assert.equal(guest.status, 200);
    assert.equal((await guest.json()).invite, true);
    delete process.env.BLOB_STORE_ID;
    process.env.BLOB_READ_WRITE_TOKEN = "placeholder";
    assert.equal((await state()).status, 200);
  } finally {
    server.close();
    server.closeAllConnections();
  }
});
