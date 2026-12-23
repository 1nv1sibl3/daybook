import { test } from "node:test";
import assert from "node:assert/strict";
import { Book } from "../server/book.ts";
import { seed } from "../server/seed.ts";
import { Conflict, withSnapshot, type Store } from "../server/storage.ts";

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
