import { Plus, Trash2, ArrowRight, Check } from "lucide-react";
import type { Draft, Preview } from "./types.ts";
import { money } from "./types.ts";
import type { Data } from "./api.ts";
type T = (k: string) => string;
export function Editor({
  data,
  drafts,
  change,
  t,
  scan,
}: {
  data: Data;
  drafts: Draft[];
  change: (ds: Draft[]) => void;
  t: T;
  scan: boolean;
}) {
  const update = (index: number, d: Draft) =>
    change(drafts.map((r, i) => (i === index ? d : r)));
  return (
    <>
      <datalist id="products">
        {data.products.map((p) => (
          <option key={p.name} value={p.name}>
            {p.stock / 1000} {p.unit}
          </option>
        ))}
      </datalist>
      {["customer", "supplier"].map((role) => (
        <datalist id={role} key={role}>
          {data.people
            .filter((p) => p.role === role)
            .map((p) => (
              <option key={p.name} value={p.name}>
                {money(p.balance)}
              </option>
            ))}
        </datalist>
      ))}
      <datalist id="categories">
        {[
          "Rent",
          "Electricity",
          "Transportation",
          "Packaging",
          "Salary",
          "Maintenance",
        ].map((c) => (
          <option key={c}>{c}</option>
        ))}
      </datalist>
      {drafts.map((d, index) => {
        const k = d.kind,
          isSale = k === "sale",
          trade = isSale || k === "purchase",
          person = k === "customer" || k === "supplier",
          product = k === "product" || k === "update",
          role = isSale || k === "collect" ? "customer" : "supplier";
        if (k === "reverse" || k === "return")
          return (
            <p key={index}>
              {t(k)} #{d.ref}
            </p>
          );
        const set = (patch: Partial<Draft>) =>
          update(index, { ...d, ...patch });
        const field = (
          key: keyof Draft,
          type = "text",
          label: string = key,
          options: Record<string, unknown> = {},
        ) => (
          <label>
            {t(label)}
            <input
              type={type}
              value={String(d[key] ?? "")}
              step={type === "number" ? "any" : undefined}
              {...options}
              onChange={(e) =>
                set({
                  [key]: e.target.value
                    ? type === "number"
                      ? Number(e.target.value)
                      : e.target.value
                    : undefined,
                })
              }
            />
          </label>
        );
        const items = d.items || [];
        return (
          <section className="fields" key={index}>
            {drafts.length > 1 && (
              <div className="spread wide">
                <b>{t(k)}</b>
                <button
                  type="button"
                  onClick={() => change(drafts.filter((_, i) => i !== index))}
                >
                  <Trash2 />
                </button>
              </div>
            )}
            {(person || product || k === "adjust") &&
              field("name", "text", "name", {
                required: true,
                list: k === "adjust" ? "products" : undefined,
                readOnly: k === "update",
              })}
            {(person || product) && field("alias")}
            {person && field("amount", "number", "openingMoney")}
            {product && (
              <>
                {field("category")}
                {field("unit", "text", "unit", {
                  placeholder: "kg, L, pkt, pcs",
                  readOnly: k === "update",
                })}
                {field("cost", "number")}
                {field("price", "number")}
                {k === "product" && field("stock", "number", "opening")}
                {field("low", "number")}
                {field("expiry", "date")}
              </>
            )}
            {k === "adjust" && field("stock", "number", "change")}
            {!person && !product && k !== "adjust" && (
              <>
                {field("date", "date", "date", {
                  max: data.today,
                  required: true,
                })}
                {(trade || ["collect", "pay", "reminder"].includes(k)) &&
                  field(
                    "party",
                    "text",
                    k === "reminder" ? "party" : role + "s",
                    { list: role },
                  )}
                {k === "expense" &&
                  field("category", "text", "category", {
                    list: "categories",
                    required: true,
                  })}
                {trade && (
                  <div className="wide">
                    {items.map((l, j) => {
                      const changeLine = (patch: Partial<typeof l>) =>
                        set({
                          items: items.map((v, h) =>
                            j === h ? { ...v, ...patch } : v,
                          ),
                        });
                      const p = data.products.find((p) => p.name === l.product);
                      return (
                        <div className="line" key={j}>
                          <label>
                            {t("products")}
                            <input
                              list="products"
                              required
                              value={l.product}
                              onChange={(e) => {
                                const product = e.target.value,
                                  p = data.products.find(
                                    (v) => v.name === product,
                                  );
                                const rate = p && (isSale ? p.price : p.cost);
                                changeLine({
                                  product,
                                  unit: undefined,
                                  price: rate ? rate / 100 : undefined,
                                });
                              }}
                            />
                          </label>
                          <label>
                            {t("qty")} {l.unit || p?.unit}
                            <input
                              type="number"
                              min=".001"
                              step=".001"
                              required
                              value={l.qty || ""}
                              onChange={(e) =>
                                changeLine({ qty: Number(e.target.value) })
                              }
                            />
                          </label>
                          <label>
                            {t("price")}
                            <input
                              type="number"
                              required
                              min=".01"
                              step=".01"
                              value={l.price ?? ""}
                              placeholder={
                                p
                                  ? String(
                                      (isSale ? p.price : p.cost || 0) / 100,
                                    )
                                  : "₹"
                              }
                              onChange={(e) =>
                                changeLine({
                                  price: e.target.value
                                    ? Number(e.target.value)
                                    : undefined,
                                })
                              }
                            />
                          </label>
                          {items.length > 1 && (
                            <button
                              aria-label={t("cancel")}
                              type="button"
                              onClick={() =>
                                set({ items: items.filter((_, h) => h !== j) })
                              }
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                    <button
                      className="link"
                      type="button"
                      onClick={() =>
                        set({ items: [...items, { product: "", qty: 1 }] })
                      }
                    >
                      <Plus />
                      {t("add")}
                    </button>
                  </div>
                )}
                {trade ? (
                  <>
                    {d.halfPaid ? (
                      <button
                        type="button"
                        onClick={() => set({ halfPaid: undefined })}
                      >
                        {t("halfPaid")} ×
                      </button>
                    ) : (
                      field("paid", "number", "paid", {
                        placeholder: t("full"),
                        required: scan,
                      })
                    )}
                    {field("due", "date")}
                    {field("discount", "number")}
                    {field("tax", "number")}
                    {field("invoice")}
                    {(scan || d.amount !== undefined) &&
                      field("amount", "number", "total")}
                  </>
                ) : k === "reminder" ? (
                  field("due", "date")
                ) : (
                  field("amount", "number", "amount", { required: true })
                )}
                {k !== "reminder" && (
                  <label>
                    {t("method")}
                    <select
                      value={d.method || "Cash"}
                      onChange={(e) => set({ method: e.target.value })}
                    >
                      {["Cash", "UPI", "Card", "Other"].map((m) => (
                        <option value={m} key={m}>
                          {t(m)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {k === "expense" && (
                  <label className="row">
                    <input
                      type="checkbox"
                      checked={!!d.monthly}
                      onChange={(e) => set({ monthly: e.target.checked })}
                    />
                    {t("monthly")}
                  </label>
                )}
              </>
            )}
            {field("note")}
          </section>
        );
      })}
      <div className="row wrap">
        {(["product", "customer", "supplier"] as const).map((kind) => (
          <button
            className="link"
            type="button"
            key={kind}
            onClick={() => change([{ kind }, ...drafts])}
          >
            <Plus size={15} />
            {t(kind)}
          </button>
        ))}
      </div>
    </>
  );
}
export function Review({ preview, t }: { preview: Preview; t: T }) {
  return (
    <>
      {preview.changes.map(({ entry: e, balance, stock, duplicate }, i) => (
        <div className="review" key={i}>
          <div className="spread">
            <b>
              {t(e.kind)} · {e.party || t(e.category)}
            </b>
            <small>{e.date}</small>
          </div>
          {e.items.map((l, j) => (
            <p key={j}>
              {l.product} · {l.qty / 1000} × {money(l.price)}
            </p>
          ))}
          {Object.entries(preview.drafts[i])
            .filter(
              ([k]) =>
                ![
                  "kind",
                  "date",
                  "party",
                  "items",
                  "paid",
                  "method",
                  "name",
                  "category",
                ].includes(k),
            )
            .map(([k, v]) => (
              <small key={k}>
                {t(k)} {String(v)} ·{" "}
              </small>
            ))}
          {!!e.total && (
            <div className="spread">
              <h2>{money(e.total)}</h2>
              <b>
                {t("paid")} {money(e.paid)} ·{" "}
                {e.paid ? t(e.method) : t("credit")}
              </b>
            </div>
          )}
          {e.total > e.paid && (
            <p>
              <b>
                {t(e.kind === "sale" ? "pending" : "payable")} ·{" "}
                {money(e.total - e.paid)}
              </b>
            </p>
          )}
          {stock.map((s, j) => (
            <p className="row" key={j}>
              {s.name} · {s.before / 1000}
              <ArrowRight />
              {s.after / 1000}
            </p>
          ))}
          {balance && (
            <p className="row">
              <Check />
              {t("balance")} {money(balance[0])}
              <ArrowRight />
              {money(balance[1])}
            </p>
          )}
          {duplicate && <p className="warn">{t("similar")}</p>}
        </div>
      ))}
    </>
  );
}
