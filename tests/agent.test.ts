import test from "node:test";
import assert from "node:assert/strict";
import { Book } from "../server/book.ts";
import { open } from "../server/migrate.ts";
import {
  ask,
  plan,
  extract,
  validateFile,
  type Provider,
} from "../server/agent.ts";

import { totals } from "../src/analysis.ts";
const output = (text: string) => [
  { type: "model_output", content: [{ type: "text", text }] },
];
test("scripted provider contract: lookup, batch, clarification and approval boundary", async () => {
  const b = new Book(open(":memory:"));
  let turn = 0;
  const provider: Provider = async (_, steps) => {
    turn++;
    if (turn === 1)
      return [
        {
          type: "function_call",
          id: "1",
          name: "inspect",
          arguments: { view: "customers" },
        },
      ];
    assert.equal(steps.at(-1)?.type, "function_result");
    if (turn === 2)
      return [
        {
          type: "function_call",
          id: "2",
          name: "prepare",
          arguments: {
            drafts: [
              { kind: "product", name: "Rice", price: 60, stock: 9 },
              { kind: "customer", name: "Raj" },
              {
                kind: "sale",
                items: [{ product: "Rice", qty: 2 }],
                paid: 30,
                party: "Raj",
              },
            ],
          },
        },
      ];
    return output("Review");
  };
  const result = await ask(b, "Create Rice, sell 2 to Raj", "en", [], provider);
  assert.equal(result.cards.length, 1);
  assert.equal(b.version(), 0);
  b.confirm(result.preview!.token);
  assert.equal(b.people()[0].balance, 9000);
  assert.equal(totals(b.records()).profit, null);
  assert.deepEqual(plan(true, true, true, false), [
    "request approval",
    "commit",
  ]);
});
test("tool-free extraction, missing data and duplicate document", async () => {
  const b = new Book(open(":memory:"));
  const bytes = Buffer.from("%PDF-1.7 Document");
  const doc = await extract("application/pdf", bytes, async (_, __, tools) => {
    assert.equal(tools, undefined);
    return output(
      JSON.stringify({
        uncertain: ["amount"],
        draft: { kind: "expense", category: "Rent" },
      }),
    );
  });
  assert.throws(() => b.preview([doc.draft]));
  const v = b.preview([{ ...doc.draft, amount: 10 }], "receipt");
  b.confirm(v.token);
  assert.throws(
    () => b.preview([{ ...doc.draft, amount: 10 }], "receipt"),
    /Duplicate/,
  );
  assert.throws(() => validateFile("image/png", bytes));
  await assert.rejects(() =>
    extract("application/pdf", bytes, async () =>
      output('{"uncertain":[],"draft":{"kind":"reverse","ref":1}}'),
    ),
  );
});
test("service failure cannot post", async () => {
  const b = new Book(open(":memory:"));
  await assert.rejects(() =>
    ask(b, "sell", "mr", [], async () => {
      throw Error("Unavailable");
    }),
  );
  assert.equal(b.version(), 0);
});
test("document totals and quantity require validation before posting", async () => {
  const b = new Book(open(":memory:"));
  b.post({ kind: "product", name: "Sugar", unit: "kg" });
  const stub = async () =>
    output(
      JSON.stringify({
        uncertain: [],
        draft: {
          kind: "purchase",
          amount: 190,
          paid: 100,
          party: "Patil Traders",
          items: [{ product: "Sugar", qty: 5, unit: "kg", price: 36 }],
        },
      }),
    );
  const doc = await extract(
    "application/pdf",
    Buffer.from("%PDF-1.7 Document"),
    stub,
  );
  b.post({ kind: "supplier", name: "Patil Traders" });
  assert.throws(() => b.preview([doc.draft]), /Conflict/);
  assert.equal(b.products()[0].stock, 0);
});
test("quantity precision and paid sale refund", () => {
  const b = new Book(open(":memory:"));
  b.post({
    kind: "product",
    name: "Rice",
    price: 33.33,
    cost: 22.22,
    stock: 1,
  });
  const v = b.preview([
    { kind: "sale", items: [{ product: "Rice", qty: 0.5 }] },
  ]);
  assert.equal(v.changes[0].entry.total, 1667);
  const sale = b.confirm(v.token)[0];
  b.confirm(b.preview([{ kind: "return", ref: sale.entry.id }]).token);
  assert.equal(totals(b.records()).profit, 0);
  assert.equal(b.products()[0].stock, 1000);
  assert.throws(() => b.preview([{ kind: "reverse", ref: sale.entry.id }]));
});

test("sales till date includes older credit sales and subtracts refunds and reversals without Gemini", async () => {
  const b = new Book(open(":memory:"));
  const never: Provider = async () => assert.fail("Unexpected model request");
  const askTotal = (text: string, lang: "en" | "hi" | "mr" = "en") =>
    ask(b, text, lang, [], never);
  assert.match((await askTotal("Sales to date?")).reply, /₹0/);
  b.post({ kind: "product", name: "Rice", price: 50, stock: 20 });
  b.post({ kind: "customer", name: "Raj" });
  const items = [{ product: "Rice", qty: 1 }];
  b.post({ kind: "sale", date: "2020-01-01", party: "Raj", paid: 20, items });
  b.post({ kind: "sale", items });
  const refunded = b.post({ kind: "sale", items });
  b.post({ kind: "return", ref: refunded.entry.id });
  const reversed = b.post({ kind: "sale", items });
  b.post({ kind: "reverse", ref: reversed.entry.id });
  b.post({ kind: "expense", amount: 300, category: "Rent" });
  const version = b.version();
  for (const [text, lang] of [
    ["what were our sales till date", "en"],
    ["What are my total sales so far?", "en"],
    ["आज तक कुल बिक्री कितनी हुई?", "hi"],
    ["आजपर्यंत एकूण विक्री किती झाली?", "mr"],
  ] as const) {
    const answer = await askTotal(text, lang);
    assert.match(answer.reply, /₹100/);
    assert.equal(answer.cards[0].totals?.sales, 10000);
    assert.equal(answer.cards[0].totals?.received, 7000);
    assert.equal(answer.preview, undefined);
  }
  assert.equal(b.version(), version);
  for (const text of [
    "What were our sales till date for Rice?",
    "Sales this month to date",
    "What were our sales today?",
  ]) {
    assert.equal(
      (await ask(b, text, "en", [], async () => output("filtered"))).reply,
      "filtered",
    );
  }
  b.db.close();
});
