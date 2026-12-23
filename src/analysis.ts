import {
  shift,
  today,
  type Entry,
  type Product,
  type Person,
} from "./types.ts";
export const base = (e: Entry) => (e.ref ? e.category : e.kind);
export const sum = <T>(rows: T[], f: (row: T) => number) =>
  rows.reduce((a, x) => a + f(x), 0);
export const financial = (e: Entry) =>
  ["sale", "expense", "purchase", "pay", "collect"].includes(base(e));
export function totals(rows: Entry[]) {
  let sales = 0,
    expenses = 0,
    purchases = 0,
    received = 0,
    outgoing = 0,
    cost = 0,
    tax = 0;
  const categoriesById = new Map(
    rows.filter((e) => e.kind === "expense").map((e) => [e.id, e.category]),
  );
  const methods: Record<string, number> = {},
    categories: Record<string, number> = {};
  for (const e of rows) {
    const k = base(e);
    if (k === "sale") {
      sales += e.total;
      tax += e.tax;
      for (const i of e.items)
        cost +=
          i.cost === null
            ? NaN
            : Math.round((Math.abs(i.qty) * i.cost) / 1000) * Math.sign(i.qty);
    }
    if (k === "purchase") purchases += e.total;
    if (k === "expense") {
      expenses += e.total;
      const c = e.ref ? categoriesById.get(e.ref) || "Reversed" : e.category;
      categories[c] = (categories[c] || 0) + e.total;
    }
    if (k === "sale" || k === "collect") {
      received += e.paid;
      methods[e.method] = (methods[e.method] || 0) + e.paid;
    } else if (financial(e)) outgoing += e.paid;
  }
  const gross = Number.isFinite(cost) ? sales - tax - cost : null;
  return {
    sales,
    received,
    purchases,
    expenses,
    gross,
    profit: gross === null ? null : gross - expenses,
    flow: received - outgoing,
    methods,
    categories,
  };
}
export function series(records: Entry[], days: number, end = today()) {
  const start = shift(end, 1 - days);
  return Array.from({ length: days }, (_, i) => {
    const date = shift(start, i);
    return { date, ...totals(records.filter((e) => e.date === date)) };
  });
}
export function allocate(records: Entry[], people: Person[]) {
  return people.map((p) => {
    const rows = records.filter((e) => e.party === p.name);
    const reversed = new Set(rows.filter((e) => e.ref).map((e) => e.ref));
    let remaining = p.balance;
    const open = [];
    for (const e of rows)
      if (
        remaining &&
        !e.ref &&
        !reversed.has(e.id) &&
        ["sale", "purchase"].includes(e.kind)
      ) {
        const left = Math.min(remaining, e.total - e.paid);
        if (left) open.push({ id: e.id, due: e.due, left });
        remaining -= left;
      }
    return {
      ...p,
      open,
      openingLeft: remaining,
      overdue: open.some((e) => e.due && e.due < today()),
    };
  });
}
export function forecast(records: Entry[], products: Product[], end = today()) {
  const days = Array.from({ length: 35 }, (_, i) => shift(end, i - 34));
  const counts = new Map(
    products.map((p) => [p.name, Array<number>(35).fill(0)]),
  );
  const first = new Map<string, string>();
  for (const e of records) {
    if (e.kind === "product") first.set(e.category, e.date);
    if (base(e) !== "sale") continue;
    const i = days.indexOf(e.date);
    if (i >= 0) for (const l of e.items) counts.get(l.product)![i] += l.qty;
  }
  return products
    .map((p) => {
      const data = counts.get(p.name)!.map((x) => Math.max(0, x));
      const available = (first.get(p.name) || "9999") <= days[0];
      const weeks = Array.from({ length: 5 }, (_, i) =>
        sum(data.slice(i * 7, i * 7 + 7), (v) => v),
      );
      const predict = (i: number) =>
        Math.round(
          (weeks[i] * 4 + weeks[i - 1] * 3 + weeks[i - 2] * 2 + weeks[i - 3]) /
            10,
        );
      const next = available ? predict(4) : null;
      const need = next === null ? null : Math.max(0, next - p.stock);
      return {
        ...p,
        weeks,
        next,
        need,
        budget:
          need !== null && p.cost !== null
            ? Math.round((need * p.cost) / 1000)
            : null,
        error: available ? Math.abs(predict(3) - weeks[4]) : null,
        baseline: available ? Math.abs(weeks[3] - weeks[4]) : null,
      };
    })
    .sort((a, b) => (b.need || 0) - (a.need || 0));
}
