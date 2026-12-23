import { test } from "node:test";
import assert from "node:assert/strict";
import { Book } from "../server/book.ts";
import { open } from "../server/migrate.ts";
import { totals, allocate, forecast } from "../src/analysis.ts";
import { today, shift, type Draft } from "../src/types.ts";
export function setup() {
  const b = new Book(open(":memory:"));
  b.post({
    kind: "product",
    name: "Sugar",
    stock: 50,
    price: 45,
    cost: 33,
    date: shift(today(), -45),
  });
  b.post({ kind: "customer", name: "Ramesh", amount: 350 });
  b.post({ kind: "supplier", name: "Patil" });
  return b;
}
const sale: Draft = {
  kind: "sale",
  party: "Ramesh",
  items: [{ product: "Sugar", qty: 5 }],
  paid: 100,
};
test("review, confirm and retry", () => {
  const b = setup(),
    v = b.preview([sale]);
  assert.equal(b.people()[0].balance, 35000);
  assert.deepEqual(v.changes[0].balance, [35000, 47500]);
  b.confirm(v.token);
  b.confirm(v.token);
  assert.equal(b.products()[0].stock, 45000);
  assert.equal(totals(b.records()).profit, 6000);
  b.post({ kind: "collect", party: "Ramesh", amount: 400 });
  assert.equal(allocate(b.records(), b.people())[0].open[0].left, 7500);
  assert.throws(() => b.post({ kind: "collect", party: "Ramesh", amount: 76 }));
});
test("purchase, supplier payment, reversal, expense and return", () => {
  const b = setup();
  const buy = b.post({
    kind: "purchase",
    items: sale.items,
    party: "Patil",
    paid: 0,
  });
  const payment = b.post({ kind: "pay", amount: 40, party: "Patil" });
  assert.equal(b.people()[1].balance, 12500);
  b.post({ kind: "reverse", ref: payment.entry.id });
  b.post({ kind: "return", ref: buy.entry.id });
  b.post({ kind: "expense", amount: 21.19, category: "Transport" });
  assert.equal(b.products()[0].stock, 50000);
  assert.equal(totals(b.records()).flow, -2119);
  assert.equal(totals(b.records()).purchases, 0);
});
test("failures roll back and tenants cannot share tokens", () => {
  const b = setup(),
    other = setup();
  for (const d of [
    { ...sale, paid: 450 },
    { ...sale, party: undefined },
    { ...sale, items: [] },
    { ...sale, items: [{ product: "Sugar", qty: -1 }] },
  ])
    assert.throws(() => b.preview([sale, d]));
  const p = b.preview([sale]);
  assert.throws(() => other.confirm(p.token));
  b.post(sale);
  assert.throws(() => b.confirm(p.token));
  assert.equal(other.products()[0].stock, 50000);
});
test("ambiguous names require selection", () => {
  const b = setup();
  b.post({ kind: "customer", name: "Ram Joshi" });
  assert.throws(() => b.preview([{ ...sale, party: "Ram" }]), /Ambiguous/);
});
test("forecast holds out last week", () => {
  const b = setup();
  b.post(sale);
  const f = forecast(b.records(), b.products())[0];
  assert.equal(f.error, 5000);
  assert.equal(f.next, 2000);
});

test("grams, half payment and incompatible dimensions", () => {
  const b = setup();
  b.post({ kind: "product", name: "Atta", unit: "kg", price: 50, stock: 3 });
  const d: Draft = {
    kind: "sale",
    party: "Ramesh",
    items: [{ product: "Atta", qty: 500, unit: "g" }],
    halfPaid: true,
  };
  const p = b.preview([d]);
  assert.equal(p.changes[0].entry.total, 2500);
  assert.equal(p.changes[0].entry.paid, 1250);
  assert.equal(p.changes[0].stock[0].after, 2500);
  assert.throws(
    () =>
      b.preview([{ ...d, items: [{ product: "Atta", qty: 500, unit: "ml" }] }]),
    /Unit/,
  );
});
