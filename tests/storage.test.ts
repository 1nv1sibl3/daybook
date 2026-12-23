import { test } from "node:test";
import assert from "node:assert/strict";
import { Book } from "../server/book.ts";
import { seed } from "../server/seed.ts";
import {
  blobStore,
  Conflict,
  withSnapshot,
  type Store,
} from "../server/storage.ts";

function fakeStore(): Store {
  const values = new Map<string, { bytes: Buffer; etag: string }>();
  return {
    async read(path) {
      return values.get(path) ?? null;
    },
    async write(path, bytes, etag) {
      if (values.get(path)?.etag !== etag) throw new Conflict();
      values.set(path, { bytes, etag: crypto.randomUUID() });
    },
  };
}

test("serverless snapshots reopen the demo, isolate shops and reject stale previews", async () => {
  const store = fakeStore();
  await withSnapshot(store, "demo", "create", (db) => seed(new Book(db)));
  const before = await withSnapshot(store, "demo", "read", (db) =>
    new Book(db).version(),
  );
  assert.ok(before > 2000);
  await withSnapshot(store, "empty", "create", () => {});
  const draft = [{ kind: "expense", category: "Rent", amount: 25 }];
  const review = () =>
    withSnapshot(store, "demo", "update", (db) => new Book(db).preview(draft));
  const [a, b] = await Promise.all([review(), review()]);
  const confirm = (id: string, token: string) =>
    withSnapshot(store, id, "update", (db) => new Book(db).confirm(token));
  await assert.rejects(confirm("empty", a.token), /Expired/);
  const responses = await Promise.all([
    confirm("demo", a.token),
    confirm("demo", a.token),
  ]);
  assert.deepEqual(responses.map((r) => r.length).sort(), [0, 1]);
  await assert.rejects(confirm("demo", b.token), /Expired/);
  assert.equal(
    await withSnapshot(store, "demo", "read", (db) => new Book(db).version()),
    before + 1,
  );
});

test("sessions persist across requests and failed storage never reports success", async () => {
  const store = fakeStore();
  await withSnapshot(store, "accounts", "update", (db) => {
    db.prepare("INSERT INTO owners(id,demo) VALUES(?,1)").run("demo");
    db.prepare("INSERT INTO sessions VALUES(?,?,?)").run("mock", "demo", 1);
  });
  assert.ok(
    await withSnapshot(store, "accounts", "read", (db) =>
      db.prepare("SELECT * FROM sessions").get(),
    ),
  );
  await assert.rejects(
    withSnapshot(store, "missing", "read", () => {}),
    /Storage/,
  );
  const fail = {
    ...store,
    async write() {
      throw Error("storage unavailable");
    },
  };
  await assert.rejects(
    withSnapshot(fail, "accounts", "update", (db) =>
      db.exec("DELETE FROM sessions"),
    ),
    /Storage/,
  );
  assert.ok(
    await withSnapshot(store, "accounts", "read", (db) =>
      db.prepare("SELECT * FROM sessions").get(),
    ),
  );
});

test("an AI draft is not replayed after a concurrent change", async () => {
  const store = fakeStore();
  await withSnapshot(store, "a", "create", () => {});
  let attempts = 0;
  await assert.rejects(
    withSnapshot(store, "a", "ask", async (db) => {
      attempts++;
      new Book(db).log("input", {});
      await withSnapshot(store, "a", "update", (other) =>
        new Book(other).log("other", {}),
      );
    }),
    /Expired/,
  );
  assert.equal(attempts, 1);
});

test("Blob conditional writes use the object version from before the uncached download", async () => {
  const calls: string[] = [];
  const meta = {
    etag: '"object"',
    size: 3,
    uploadedAt: new Date(),
    contentType: "application/octet-stream",
    contentDisposition: "",
    cacheControl: "",
    pathname: "shop",
    url: "https://example.invalid/shop",
    downloadUrl: "https://example.invalid/shop",
  };
  const store = blobStore({
    async head() {
      calls.push("head");
      return meta;
    },
    async get(_, options) {
      calls.push("get");
      assert.equal(options.useCache, false);
      assert.equal(options.access, "private");
      return {
        statusCode: 200,
        stream: new Response("abc").body!,
        headers: new Headers(),
        blob: { ...meta, etag: 'W/"download"' },
      };
    },
    async put(_, __, options) {
      calls.push("put");
      assert.equal(options.ifMatch, meta.etag);
      assert.equal(options.allowOverwrite, true);
      return meta;
    },
  });
  const snapshot = await store.read("shop", true);
  assert.equal(snapshot?.bytes.toString(), "abc");
  await store.write("shop", Buffer.from("new"), snapshot?.etag);
  await store.read("shop", false);
  assert.deepEqual(calls, ["head", "get", "put", "get"]);
});
