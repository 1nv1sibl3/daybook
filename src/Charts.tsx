import { money, type Entry } from "./types.ts";
import { totals, series, sum } from "./analysis.ts";
import type { Data } from "./api.ts";
import { download } from "./api.ts";
import { useState } from "react";
type T = (s: string) => string;
export function Spark({ values, color }: { values: number[]; color: string }) {
  const lo = Math.min(...values),
    hi = Math.max(...values);
  const coords = values.map((n, i) => [
    (i * 108) / (values.length - 1),
    34 - ((n - lo) * 29) / (hi - lo || 1),
  ]);
  const path = coords
    .map(([x, y], i) => {
      const prev = coords[i - 1];
      return i
        ? "C" +
            (x + prev[0]) / 2 +
            " " +
            prev[1] +
            " " +
            (x + prev[0]) / 2 +
            " " +
            y +
            " " +
            x +
            " " +
            y
        : "M0 " + y;
    })
    .join(" ");
  const id = "spark" + color.slice(1);
  return (
    <svg className="spark" viewBox="-2 0 113 44">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={color} stopOpacity=".25" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path + " L108 44H0Z"} fill={"url(#" + id + ")"} />
      <path
        d={path}
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
        stroke={color}
      />
    </svg>
  );
}
export function Metrics({
  stats,
  t,
}: {
  stats: ReturnType<typeof totals>;
  t: T;
}) {
  return (
    <div className="metricGrid">
      {(
        [
          "sales",
          "received",
          "expenses",
          "purchases",
          "gross",
          "profit",
          "flow",
        ] as const
      ).map((k) => (
        <div key={k}>
          <small>{t(k)}</small>
          <b>{stats[k] === null ? t("unknown") : money(stats[k])}</b>
        </div>
      ))}
    </div>
  );
}
export function Bars({ values }: { values: [string, number][] }) {
  const max = Math.max(1, ...values.map((x) => Math.abs(x[1])));
  return (
    <div>
      {values.map(([label, n], i) => (
        <div key={i} className="bar">
          <span>{label}</span>
          <i style={{ width: (Math.abs(n) * 100) / max + "%" }} />
          <b>{money(n)}</b>
        </div>
      ))}
    </div>
  );
}
export function Reports({
  data,
  t,
  initial,
}: {
  data: Data;
  t: T;
  initial: string;
}) {
  const [period, choose] = useState(initial),
    [method, filter] = useState("");
  const days =
    period === "week"
      ? 7
      : period === "today"
        ? 1
        : Number(data.today.slice(-2));
  const records = data.records.filter(
    (e) => !method || (e.paid && e.method === method),
  );
  const points = series(records, days * 2),
    start = points[days].date;
  const rows = records.filter((e) => e.date >= start),
    stats = totals(rows);
  const previous = totals(
    records.filter((e) => e.date >= points[0].date && e.date < start),
  );
  const products = data.products;
  const valuation = products.some((p) => p.stock && p.cost === null)
    ? null
    : sum(products, (p) => Math.round((p.stock * (p.cost || 0)) / 1000));
  return (
    <div className="panel">
      <div className="spread wrap">
        <div className="row wrap">
          {["today", "week", "month"].map((p) => (
            <button
              key={p}
              className={p === period ? "pill active" : "pill"}
              onClick={() => choose(p)}
            >
              {t(p)}
            </button>
          ))}
        </div>
        <div className="row">
          <select value={method} onChange={(e) => filter(e.target.value)}>
            {["", "Cash", "UPI", "Card", "Other"].map((m) => (
              <option key={m} value={m}>
                {t(m || "all")}
              </option>
            ))}
          </select>
          <button onClick={() => download(rows)}>CSV</button>
          <button onClick={() => print()}>{t("print")}</button>
        </div>
      </div>
      <h3>
        {start} — {data.today}
      </h3>
      <Metrics stats={stats} t={t} />
      <h3>{t("sales")}</h3>
      {days > 1 && (
        <Daily
          t={t}
          points={points
            .slice(days)
            .map((p) => [p.date, p.sales, p.received, p.expenses])}
        />
      )}
      <Bars
        values={[
          [t(period), stats.sales],
          [t("previous"), previous.sales],
        ]}
      />
      <div className="reportgrid">
        <div>
          <h3>{t("received")}</h3>
          <Bars values={Object.entries(stats.methods)} />
        </div>
        <div>
          <h3>{t("expenses")}</h3>
          <Pie values={stats.categories} />
          <Bars values={Object.entries(stats.categories)} />
        </div>
      </div>
      <h3>
        {t("stock")} · {t("valuation")}{" "}
        {valuation === null ? t("unknown") : money(valuation)}
      </h3>
      <p>
        {t("pending")}{" "}
        {money(
          sum(
            data.people.filter((p) => p.role === "customer"),
            (p) => p.balance,
          ),
        )}{" "}
        · {t("payable")}{" "}
        {money(
          sum(
            data.people.filter((p) => p.role === "supplier"),
            (p) => p.balance,
          ),
        )}
      </p>
      <h3>{t("products")}</h3>
      <Bars values={performanceRows(rows)} />
    </div>
  );
}
function performanceRows(rows: Entry[]): [string, number][] {
  const values = new Map<string, number>();
  for (const e of rows)
    if (e.kind === "sale" || (e.ref && e.category === "sale"))
      for (const i of e.items)
        values.set(
          i.product,
          (values.get(i.product) || 0) + Math.round((i.qty * i.price) / 1000),
        );
  return [...values].sort((a, b) => b[1] - a[1]).slice(0, 10);
}
export function Faculty({ data }: { data: Data }) {
  const p = data.products.filter((p) => p.error !== null);
  return (
    <div className="panel">
      <h2>Demand · chronological holdout</h2>
      {p.length ? (
        <>
          <p>
            Mean absolute error in product units across {p.length} products.
            Train on 28 days and predict the next 7.
          </p>
          <p>
            Weighted average{" "}
            <b>{(sum(p, (x) => x.error!) / 1000 / p.length).toFixed(2)}</b> ·
            Prior week{" "}
            <b>{(sum(p, (x) => x.baseline!) / 1000 / p.length).toFixed(2)}</b>
          </p>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "Product",
                    "W1",
                    "W2",
                    "W3",
                    "W4",
                    "Actual",
                    "Error",
                    "Baseline error",
                  ].map((v) => (
                    <th key={v}>{v}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {p.map((v) => (
                  <tr key={v.name}>
                    <td>{v.name}</td>
                    {[...v.weeks, v.error!, v.baseline!].map((n, i) => (
                      <td key={i}>{n / 1000}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <p>35 days required</p>
      )}
      <h2>Observed events · UTC</h2>
      <p>
        Amounts in paise, quantities in thousandths. Plans show possible next
        steps.
      </p>
      {data.events.map((event, i) => (
        <details key={i} open={i === 0}>
          <summary>
            {event.at} · {event.action} {event.data.name}
          </summary>
          <pre>{JSON.stringify(event.data, null, 2)}</pre>
        </details>
      ))}
    </div>
  );
}

export function Daily({
  points,
  t,
}: {
  points: [string, number, number, number][];
  t: T;
}) {
  const [selected, pick] = useState<number>(),
    [index, metric] = useState(1);
  const maximum = Math.max(1, ...points.map((p) => Math.abs(Number(p[index]))));
  const point = points[selected ?? points.length - 1] || points.at(-1)!;
  return (
    <div className="daily">
      <div className="spread wrap">
        <select
          aria-label={t("reports")}
          value={index}
          onChange={(e) => metric(+e.target.value)}
        >
          {["sales", "received", "expenses"].map((k, i) => (
            <option key={k} value={i + 1}>
              {t(k)}
            </option>
          ))}
        </select>
        <span>
          {point[0]} · <b>{money(Number(point[index]))}</b>
        </span>
      </div>
      <div className="columns">
        {points.map((p, i) => (
          <button
            title={p[0] + " " + money(Number(p[index]))}
            key={p[0]}
            onFocus={() => pick(i)}
            onMouseEnter={() => pick(i)}
            onClick={() => pick(i)}
          >
            <i
              className={p === point ? "selected" : ""}
              style={{
                height:
                  Math.max(1, (100 * Math.abs(Number(p[index]))) / maximum) +
                  "%",
              }}
            />
          </button>
        ))}
      </div>
      <div className="spread">
        <small>{points[0][0]}</small>
        <small>{points.at(-1)![0]}</small>
      </div>
    </div>
  );
}
export function Pie({ values }: { values: Record<string, number> }) {
  const colors = ["#0a7568", "#eeb056", "#7b6cbb", "#598fc1", "#df7754"];
  const entries = Object.entries(values);
  if (entries.length < 2 || entries.some(([, v]) => v <= 0)) return null;
  const total = sum(entries, (p) => p[1]);
  let angle = 0;
  const gradient = entries
    .map(([, v], i) => {
      const start = angle;
      angle += (v * 360) / total;
      return colors[i % 5] + " " + start + "deg " + angle + "deg";
    })
    .join(",");
  return (
    <div className="row wrap">
      <div
        className="pie"
        style={{ background: "conic-gradient(" + gradient + ")" }}
      />
      {entries.map(([k, v], i) => (
        <small
          key={k}
          style={{ borderLeft: "8px solid " + colors[i % 5], paddingLeft: 5 }}
        >
          {k} {Math.round((v * 100) / total)}%
        </small>
      ))}
    </div>
  );
}
