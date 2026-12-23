import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { z } from "zod";
import {
  kinds,
  today,
  type Draft,
  type Product,
  type Person,
  type Entry,
  type Change,
  type Preview,
} from "../src/types.ts";
const str = z.string().trim().min(1).max(160),
  opt = str.optional();
const num = z.number().min(0).max(10000000),
  cash = num.multipleOf(0.01).optional(),
  qty = num.multipleOf(0.001);
export const draft = z.strictObject({
  kind: z.enum(kinds),
  date: z.iso.date().optional(),
  name: opt,
  alias: opt,
  category: opt,
  unit: opt,
  cost: cash,
  price: cash,
  stock: z.number().min(-10000000).max(10000000).multipleOf(0.001).optional(),
  low: qty.optional(),
  expiry: z.iso.date().optional(),
  party: opt,
  amount: cash,
  paid: cash,
  halfPaid: z.boolean().optional(),
  method: z.enum(["Cash", "UPI", "Card", "Other"]).optional(),
  discount: cash,
  tax: cash,
  due: z.iso.date().optional(),
  note: opt,
  invoice: opt,
  ref: z.number().int().positive().optional(),
  items: z
    .array(
      z.strictObject({
        product: str,
        qty: qty.positive(),
        unit: opt,
        price: cash,
      }),
    )
    .min(1)
    .max(80)
    .optional(),
  monthly: z.boolean().optional(),
});
export function check(ok: unknown, msg = "Invalid"): asserts ok {
  if (!ok) throw new Error(msg);
}
const paise = (v?: number) => Math.round((v ?? 0) * 100);
const units = (v?: number) => Math.round((v ?? 0) * 1000);
export const lineTotal = (qty: number, rate: number) => {
  check(Number.isSafeInteger(qty * rate), "Limit");
  return Math.round((qty * rate) / 1000);
};
export function convertQty(n: number, from: string | undefined, to: string) {
  const norm = (v: string) => v.trim().toLowerCase();
  const unit = norm(from || to),
    target = norm(to);
  if (unit === target) return units(n);
  const scales: Record<string, [string, number]> = {
    kg: ["weight", 1000],
    g: ["weight", 1],
    l: ["volume", 1000],
    ml: ["volume", 1],
    pkt: ["pack", 1],
    packet: ["pack", 1],
    packets: ["pack", 1],
    pack: ["pack", 1],
    pcs: ["piece", 1],
    pc: ["piece", 1],
    piece: ["piece", 1],
    pieces: ["piece", 1],
  };
  const a = scales[unit],
    b = scales[target];
  check(a && b && a[0] === b[0], "Unit|" + to);
  const result = (units(n) * a[1]) / b[1];
  check(
    Number.isSafeInteger(result) && result > 0 && result <= 1e10,
    "Quantity",
  );
  return result;
}
export function match<T extends { name: string; alias: string }>(
  data: T[],
  value?: string,
) {
  const key = value?.trim().toLowerCase();
  const exact = data.find((p) => p.name.toLowerCase() === key);
  if (exact) return exact;
  const hits = data.filter(
    (p) =>
      key &&
      [p.name, ...p.alias.split(",")].some((a) =>
        a.trim().toLowerCase().startsWith(key),
      ),
  );
  check(hits.length < 2, "Ambiguous|" + hits.map((h) => h.name).join(" / "));
  check(hits.length, "Missing|" + (value || ""));
  return hits[0];
}
export class Book {
  constructor(public db: DatabaseSync) {}
  all<T>(sql: string, ...args: SQLInputValue[]) {
    return this.db.prepare(sql).all(...args) as T[];
  }
  run(sql: string, ...args: SQLInputValue[]) {
    return this.db.prepare(sql).run(...args);
  }
  atomic<T>(f: () => T, rollback = false) {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const result = f();
      this.db.exec(rollback ? "ROLLBACK" : "COMMIT");
      return result;
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
  products() {
    return this.all<Product>("SELECT * FROM products");
  }
  people() {
    return this.all<Person>("SELECT * FROM people ORDER BY balance DESC");
  }
  records() {
    const rows = this.all<Entry>(
      "SELECT * FROM entries ORDER BY date DESC,id DESC",
    );
    const ids = new Map(rows.map((r) => [r.id, r]));
    for (const r of rows) r.items = [];
    for (const { entry, ...line } of this.all<
      Entry["items"][number] & { entry: number }
    >("SELECT * FROM lines"))
      ids.get(entry)!.items.push(line);
    return rows;
  }
  log(action: string, data: unknown) {
    this.run(
      "INSERT INTO events(action,data) VALUES(?,?)",
      action,
      JSON.stringify(data),
    );
  }
  events(limit = 20) {
    return this.all<{ at: string; action: string; data: string }>(
      "SELECT * FROM events ORDER BY id DESC LIMIT ?",
      limit,
    ).map((e) => ({ ...e, data: JSON.parse(e.data) }));
  }
  version() {
    return this.all<{ v: number }>(
      "SELECT coalesce(max(id),0) v FROM entries",
    )[0].v;
  }
  post(d: Draft): Change {
    const {
      kind,
      name,
      alias = "",
      unit = "pcs",
      low = 0,
      expiry = "",
      category = "",
      stock = 0,
    } = d;
    const date = d.date || today();
    check(date <= today(), "Date");
    check(!d.ref || kind === "return" || kind === "reverse");
    check(
      !d.halfPaid ||
        (d.paid === undefined && ["sale", "purchase"].includes(kind)),
    );
    const e: Entry = {
      id: 0,
      kind,
      date,
      party: null,
      category,
      total: 0,
      paid: 0,
      method: d.method || "Cash",
      due: d.due || "",
      invoice: d.invoice || "",
      note: d.note || "",
      discount: paise(d.discount),
      tax: paise(d.tax),
      ref: d.ref || null,
      items: [],
      monthly: d.monthly ? 1 : 0,
    };
    const change: Change = { entry: e, stock: [], duplicate: false };
    let delta = 0;
    function move(p: Product, q: number) {
      const after = p.stock + q;
      check(after >= 0, "Stock|" + p.name);
      change.stock.push({ name: p.name, before: p.stock, after });
      p.stock = after;
    }
    const products = this.products();
    if (kind === "product" || kind === "update" || kind === "adjust") {
      check(name, "Name");
      e.category = name;
      if (kind === "product") {
        check(
          !products.some((p) => p.name.toLowerCase() === name.toLowerCase()) &&
            stock >= 0,
          "Duplicate",
        );
        this.run(
          "INSERT INTO products VALUES(?,?,?,?,?,?,?,?,?)",
          name,
          alias,
          unit,
          category,
          d.cost === undefined ? null : paise(d.cost),
          paise(d.price),
          units(stock),
          units(low),
          expiry,
        );
        change.stock.push({ name, before: 0, after: units(stock) });
      } else {
        const p = match(products, name);
        if (kind === "adjust") {
          check(stock, "Quantity");
          move(p, units(stock));
        } else
          this.run(
            "UPDATE products SET alias=?,category=?,cost=?,price=?,low=?,expiry=? WHERE name=?",
            d.alias ?? p.alias,
            d.category ?? p.category,
            d.cost === undefined ? p.cost : paise(d.cost),
            d.price === undefined ? p.price : paise(d.price),
            d.low === undefined ? p.low : units(low),
            d.expiry ?? p.expiry,
            p.name,
          );
      }
    } else if (kind === "supplier" || kind === "customer") {
      check(name, "Name");
      check(
        !this.people().some((p) => p.name.toLowerCase() === name.toLowerCase()),
        "Duplicate",
      );
      this.run(
        "INSERT INTO people VALUES(?,?,?,?)",
        name,
        alias,
        kind,
        paise(d.amount),
      );
      e.party = name;
      change.balance = [0, paise(d.amount)];
    } else if (kind === "reverse" || kind === "return") {
      const original = this.all<Entry>(
        "SELECT * FROM entries WHERE id=?",
        d.ref ?? 0,
      )[0];
      check(
        original &&
          ["sale", "purchase", "expense", "collect", "pay"].includes(
            original.kind,
          ) &&
          !this.all("SELECT id FROM entries WHERE ref=?", original.id).length,
        "Reversed",
      );
      check(kind === "reverse" || ["sale", "purchase"].includes(original.kind));
      e.date = kind === "reverse" ? original.date : date;
      check(e.date >= original.date, "Date");
      e.party = original.party;
      e.category = original.kind;
      e.total = -original.total;
      e.paid = -original.paid;
      e.method = original.method;
      e.discount = -original.discount;
      e.tax = -original.tax;
      delta = ["collect", "pay"].includes(original.kind)
        ? original.paid
        : e.total - e.paid;
      e.items = this.all(
        "SELECT product,-qty qty,price,cost FROM lines WHERE entry=?",
        original.id,
      );
      for (const item of e.items)
        move(
          match(products, item.product),
          item.qty * (original.kind === "sale" ? -1 : 1),
        );
    } else if (kind === "reminder") {
      check(d.due && d.note, "Missing");
      if (d.party) e.party = match(this.people(), d.party).name;
    } else {
      check(!d.ref);
      const role = ["sale", "collect"].includes(kind) ? "customer" : "supplier";
      if (d.party)
        e.party = match(
          this.people().filter((p) => p.role === role),
          d.party,
        ).name;
      if (kind === "sale" || kind === "purchase") {
        check(d.items?.length, "Items");
        for (const i of d.items) {
          const p = match(products, i.product);
          const rate =
            i.price === undefined
              ? kind === "sale"
                ? p.price
                : p.cost
              : paise(i.price);
          check(rate && rate > 0, "Price|" + p.name);
          const q = convertQty(i.qty, i.unit, p.unit);
          e.total += lineTotal(q, rate);
          move(p, kind === "sale" ? -q : q);
          e.items.push({ product: p.name, qty: q, price: rate, cost: p.cost });
        }
        check(e.total >= e.discount && e.total <= 1000000000, "Limit");
        e.total += e.tax - e.discount;
        check(
          d.amount === undefined || paise(d.amount) === e.total,
          "Conflict|" + e.total / 100,
        );
        e.paid = d.halfPaid
          ? Math.round(e.total / 2)
          : d.paid === undefined
            ? e.total
            : paise(d.paid);
        check(e.paid <= e.total, "Paid");
        delta = e.total - e.paid;
        check(!delta || e.party, "Party");
        if (e.invoice)
          check(
            !this.all(
              "SELECT id FROM entries WHERE invoice=? AND party IS ? AND kind=? AND id NOT IN (SELECT ref FROM entries WHERE kind=?)",
              e.invoice,
              e.party,
              kind,
              "reverse",
            ).length,
            "Duplicate",
          );
      } else {
        check(d.amount, "Amount");
        e.total = e.paid = paise(d.amount);
        if (kind === "expense") check(category, "Category");
        else {
          check(e.party, "Party");
          delta = -e.total;
        }
      }
    }
    if (delta && e.party) {
      const p = this.people().find((p) => p.name === e.party)!;
      check(p.balance + delta >= 0, "Balance");
      change.balance = [p.balance, p.balance + delta];
      this.run(
        "UPDATE people SET balance=balance+? WHERE name=?",
        delta,
        e.party,
      );
    }
    for (const s of change.stock)
      this.run("UPDATE products SET stock=? WHERE name=?", s.after, s.name);
    change.duplicate =
      e.total > 0 &&
      !!this.all(
        "SELECT id FROM entries WHERE date=? AND kind=? AND party IS ? AND total=? AND paid=? LIMIT 1",
        e.date,
        kind,
        e.party,
        e.total,
        e.paid,
      ).length;
    e.id = Number(
      this.run(
        "INSERT INTO entries VALUES(NULL,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        kind,
        e.date,
        e.party,
        e.category,
        e.total,
        e.paid,
        e.method,
        e.due,
        e.invoice,
        e.note,
        e.discount,
        e.tax,
        e.ref,
        e.monthly,
      ).lastInsertRowid,
    );
    for (const l of e.items)
      this.run(
        "INSERT INTO lines VALUES(?,?,?,?,?)",
        e.id,
        l.product,
        l.qty,
        l.price,
        l.cost,
      );
    return change;
  }
  preview(input: unknown, document: string | null = null): Preview {
    const drafts = z.array(draft).min(1).max(30).parse(input);
    if (document)
      check(
        !this.all(
          "SELECT token FROM previews WHERE document=? AND done=1",
          document,
        ).length,
        "Duplicate",
      );
    const changes = this.atomic(() => drafts.map((d) => this.post(d)), true);
    const token = crypto.randomUUID();
    this.run(
      "INSERT INTO previews VALUES(?,?,?,?,?,0)",
      token,
      this.version(),
      JSON.stringify(drafts),
      Date.now(),
      document,
    );
    this.log("review", { drafts, changes });
    return { token, changes, drafts };
  }
  confirm(token: string) {
    return this.atomic(() => {
      const p = this.all<{
        version: number;
        data: string;
        done: number;
        created: number;
        document: string | null;
      }>("SELECT * FROM previews WHERE token=?", token)[0];
      check(p, "Expired");
      if (p.done) return [];
      check(
        p.version === this.version() && Date.now() - p.created < 900000,
        "Expired",
      );
      const drafts: Draft[] = JSON.parse(p.data);
      const changes = drafts.map((d) => this.post(d));
      this.run("UPDATE previews SET done=1 WHERE token=?", token);
      this.log("confirmed", { changes, drafts, document: p.document });
      return changes;
    });
  }
}
