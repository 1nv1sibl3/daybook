import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { reserveCall } from "../server/quota.ts";
import { relevantNames } from "../server/agent.ts";
import { Book } from "../server/book.ts";
import { open } from "../server/migrate.ts";
test("Gemini quota shared across calls with rolling minute and day limits", () => {
  const db = new DatabaseSync(":memory:");
  reserveCall(db, 0, 1, 2);
  assert.throws(() => reserveCall(db, 10000, 1, 2), /Quota/);
  reserveCall(db, 61000, 1, 2);
  assert.throws(() => reserveCall(db, 122000, 1, 2), /Quota/);
  reserveCall(db, 86400001, 1, 2);
  db.close();
});
test("Marathi aliases in inflected speech resolve relevant English catalogue names", () => {
  const book = new Book(open(":memory:"));
  book.post({ kind: "product", name: "Sugar", alias: "साखर,चीनी" });
  book.post({ kind: "customer", name: "Ramesh Patil", alias: "रमेश" });
  book.post({ kind: "customer", name: "Amit Pawar" });
  const result = relevantNames(book, "रमेश पाटीलला पाच किलो साखर दिली");
  assert.deepEqual(result.people, [["Ramesh Patil", "रमेश"]]);
  assert.deepEqual(result.products, [["Sugar", "साखर,चीनी"]]);
  book.db.close();
});
