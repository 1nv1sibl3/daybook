import { Book } from "../server/book.ts";
import { open } from "../server/migrate.ts";
import { seed } from "../server/seed.ts";
import { forecast, series, sum, totals } from "../src/analysis.ts";
const b = new Book(open(":memory:"));
seed(b);
const records = b.records(),
  daily = series(records, 84),
  products = forecast(records, b.products());
const ordered = daily.map((d) => d.sales / 100).sort((a, b) => a - b);
const metrics = {
  entries: records.length,
  products: products.length,
  days: daily.length,
  totalsPaise: totals(records),
  salesRangeRupees: [ordered[0], ordered.at(-1)],
  weightedMAE: sum(products, (p) => p.error!) / products.length / 1000,
  priorWeekMAE: sum(products, (p) => p.baseline!) / products.length / 1000,
};
console.log(JSON.stringify(metrics, null, 2));
b.db.close();
