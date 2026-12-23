import React, { useState, useEffect, useRef, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/noto-sans-devanagari";
import "./styles.css";
import {
  LayoutDashboard,
  BookOpen,
  Users,
  Package,
  ChartColumn,
  Settings,
  Store as Shop,
  Bell,
  Languages,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  ArrowUpRight,
  ArrowDownLeft,
  ShoppingBag,
  ShoppingCart,
  Wallet,
  ScanLine,
  Mic,
  Send,
  Plus,
  X,
  Check,
  TriangleAlert,
  Clock3,
  Search,
  Undo2,
  Camera,
  FileUp,
  Printer,
  Menu,
  AudioLines,
  IndianRupee,
  Coins,
  HandCoins,
  LogOut,
  RotateCcw,
  NotebookText,
} from "lucide-react";
import { Store } from "./Store.tsx";
import { translate } from "./i18n.ts";
import {
  money,
  today,
  shift,
  type Lang,
  type Kind,
  type Draft,
  type Entry,
  type Preview,
} from "./types.ts";
import { series, base, financial, sum } from "./analysis.ts";
import { api, download, encode, type Data } from "./api.ts";
import { Editor, Review } from "./Forms.tsx";
import {
  Daily,
  Pie,
  Spark,
  Bars,
  Metrics,
  Reports,
  Faculty,
} from "./Charts.tsx";
const Voice = lazy(() => import("./Voice.tsx"));
const brand = import.meta.env.VITE_BRAND ?? "Daybook";
document.title = brand || "Shop";
const nav = {
  home: LayoutDashboard,
  records: BookOpen,
  people: Users,
  stock: Package,
  reports: ChartColumn,
};
const actions = {
  sold: ShoppingBag,
  bought: ShoppingCart,
  spent: Wallet,
  scan: ScanLine,
};
const kinds: Kind[] = [
  "sale",
  "purchase",
  "expense",
  "collect",
  "pay",
  "product",
  "customer",
  "supplier",
  "adjust",
  "reminder",
];
const languages = { en: "English", hi: "हिन्दी", mr: "मराठी" };
function blank(kind: Kind): Draft {
  return {
    kind,
    date: today(),
    items: ["sale", "purchase"].includes(kind)
      ? [{ product: "", qty: 1 }]
      : undefined,
  };
}
type Person = Data["people"][number];
type Product = Data["products"][number];
function App() {
  const [lang, language] = useState<Lang>((localStorage.lang as Lang) || "en"),
    t = translate(lang);
  const [data, hydrate] = useState<Data>(),
    [guest, login] = useState(false),
    [allowDemo, allow] = useState(true),
    [signup, register] = useState(false);
  const [page, show] = useState(
      location.pathname === "/faculty" ? "faculty" : "home",
    ),
    [modal, open] = useState(""),
    [err, error] = useState(""),
    [busy, working] = useState(false);
  const [needsInvite, requireInvite] = useState(false),
    [invite, setInvite] = useState("");
  const [offline, disconnect] = useState(!navigator.onLine);
  const [drafts, edit] = useState<Draft[]>([]),
    [preview, review] = useState<Preview>(),
    [entry, select] = useState<Entry>(),
    [person, who] = useState<Person>(),
    [product, stock] = useState<Product>();
  const [search, query] = useState(""),
    [filter, choose] = useState(""),
    [limit, more] = useState(30),
    [toast, notify] = useState<Entry>();
  const [prompt, type] = useState(""),
    [answer, respond] = useState<any>(),
    [initial, mic] = useState(false),
    [scan, file] = useState<any>(),
    [url, source] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const refresh = async () => {
    const state = await api("state");
    if (state.guest) {
      allow(state.demo);
      requireInvite(state.invite);
      login(true);
      hydrate(undefined);
    } else {
      hydrate(state);
      login(false);
    }
  };
  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    working(true);
    error("");
    try {
      await action();
    } catch (e) {
      error(
        e instanceof Error && !(e instanceof TypeError) ? e.message : "Offline",
      );
    } finally {
      working(false);
    }
  };
  useEffect(() => {
    void run(refresh);
    const update = () => disconnect(!navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
  }, []);
  useEffect(() => {
    localStorage.lang = lang;
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    if (modal && dialog.current) {
      dialog.current.showModal();
      dialog.current.scrollTop = 0;
    } else dialog.current?.close();
  }, [modal]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => notify(undefined), 6500);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  const languageMenu = (
    <label className="language">
      <Languages size={18} />
      {languages[lang]}
      <ChevronDown size={15} />
      <select
        aria-label={t("language")}
        value={lang}
        onChange={(e) => language(e.target.value as Lang)}
      >
        {Object.entries(languages).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </label>
  );
  const message = err || (offline ? "Offline" : "");
  const alert = message && (
    <p role="alert" className="warn">
      {t(message.split("|")[0])} {message.split("|")[1]}
    </p>
  );
  function session(action: string, body?: any) {
    void run(async () => {
      await api(
        action,
        action === "register" || action === "demo" ? { ...body, invite } : body,
      );
      location.href = "/";
    });
  }
  const logo = (
    <div className="logo">
      <span>
        <Shop />
      </span>
      {brand || t("myShop")}
    </div>
  );
  if (!data)
    return (
      <main className="gate">
        <section className="panel">
          <div className="spread">
            {logo}
            {languageMenu}
          </div>
          <div className="gateArt">
            <Store />
          </div>
          {guest && needsInvite && (signup || allowDemo) && (
            <label>
              {t("invite")}
              <input
                type="password"
                name="invite"
                autoComplete="off"
                value={invite}
                onChange={(e) => setInvite(e.target.value)}
              />
            </label>
          )}
          {guest && (
            <>
              <h2>{t(signup ? "register" : "login")}</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  session(
                    signup ? "register" : "login",
                    Object.fromEntries(new FormData(e.currentTarget)),
                  );
                }}
              >
                {[
                  ...(signup ? ["owner", "shop", "type"] : []),
                  "login",
                  "password",
                ].map((key) => (
                  <label key={key}>
                    {t(key === "login" ? "account" : key)}
                    <input
                      required
                      type={key === "password" ? "password" : "text"}
                      name={key}
                    />
                  </label>
                ))}
                <button className="primary" disabled={busy}>
                  {t(signup ? "register" : "login")}
                </button>
              </form>
              <button onClick={() => register(!signup)}>
                {t(signup ? "login" : "register")}
              </button>
              {allowDemo && (
                <button
                  className="demo"
                  disabled={busy}
                  onClick={() => session("demo")}
                >
                  <Shop />
                  {t("demo")}
                  <ArrowRight />
                </button>
              )}
            </>
          )}
          {busy && <p>{t("wait")}</p>}
          {alert}
          {!guest && err && (
            <button onClick={() => run(refresh)}>
              <RotateCcw />
            </button>
          )}
        </section>
      </main>
    );
  const { user, people, products, records } = data;
  const low = products.filter((p) => p.stock <= p.low),
    overdue = people.filter((p) => p.overdue);
  const reminders = records.filter(
    (e) =>
      (e.kind === "reminder" && e.due <= data.today) ||
      (e.monthly &&
        e.date < data.today &&
        e.date.slice(-2) === data.today.slice(-2)),
  );
  const expiring = products.filter(
    (p) => p.expiry && p.expiry <= shift(data.today, 7),
  );
  const customers = people.filter((p) => p.role === "customer" && p.balance);
  const pending = sum(customers, (p) => p.balance);
  const points = series(records, 14, data.today),
    now = points.at(-1)!;
  const priorWeek = sum(points.slice(0, 7), (p) => p.sales),
    currentWeek = sum(points.slice(7), (p) => p.sales);
  const trend =
    priorWeek > 0
      ? Math.round(((currentWeek - priorWeek) * 1000) / priorWeek) / 10
      : null;
  const financials = records.filter(financial);
  const reset = () => {
    error("");
    review(undefined);
    edit([]);
    file(undefined);
    source("");
    respond(undefined);
    mic(false);
  };
  const close = () => {
    reset();
    open("");
  };
  const go = (p: string, f = "") => {
    close();
    show(p);
    choose(f);
    query("");
    more(30);
    window.scrollTo(0, 0);
    history.replaceState(null, "", p === "faculty" ? "/faculty" : "/");
  };
  const create = (kind: Kind, values: Partial<Draft> = {}) => {
    reset();
    edit([{ ...blank(kind), ...values }]);
    open("edit");
  };
  const inspect = (e: Entry) => {
    select(e);
    open("invoice");
  };
  const profile = (p: Person) => {
    who(p);
    open("people");
  };
  const detail = (p: Product) => {
    stock(p);
    open("stock");
  };
  const prepare = (ds: Draft[]) =>
    run(async () => {
      const v = await api("preview", { drafts: ds, document: scan?.document });
      edit(ds);
      review(v);
      open("review");
    });
  const reverse = (e: Entry, kind: Kind = "reverse") => {
    reset();
    void prepare([{ kind, ref: e.id }]);
  };
  const confirm = () =>
    run(async () => {
      const changes = await api("confirm", { token: preview?.token });
      await refresh();
      close();
      notify(changes.at(-1)?.entry);
    });
  const ask = (text: string) => {
    if (!text.trim()) return;
    open("assistant");
    type("");
    respond(undefined);
    void run(async () => {
      review(undefined);
      const result = await api("ask", {
        text,
        lang,
        pending: drafts.map((d) => ({
          ...d,
          items: d.items?.filter((i) => i.product && i.qty).length
            ? d.items.filter((i) => i.product && i.qty)
            : undefined,
        })),
        document: scan?.document,
      });
      if (result.cancelled) {
        reset();
        respond({ ...result, text });
        return;
      }
      respond({ ...result, text });
      if (result.preview) {
        review(result.preview);
        edit(result.preview.drafts);
      } else if (result.edit) {
        review(undefined);
        edit(result.edit);
      }
      if (result.warning) error(result.warning);
      await refresh();
    });
  };
  const assistant = (listen = false) => {
    mic(listen);
    open("assistant");
  };
  const upload = async (f: File) => {
    if (f.size > 16000000) throw Error("File");
    let blob: Blob = f;
    if (
      f.type.startsWith("image/") &&
      (f.type !== "image/png" || f.size >= 3000000)
    ) {
      const image = await createImageBitmap(f),
        scale = Math.min(1, 2000 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = image.width * scale;
      canvas.height = image.height * scale;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      image.close();
      blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(Error("File"))),
          "image/jpeg",
          0.88,
        ),
      );
    }
    if (blob.size >= 3000000) throw Error("File");
    source(URL.createObjectURL(blob));
    const parsed = await api("scan", {
      file: await encode(blob),
      type: blob.type,
    });
    const d = parsed.draft;
    const units = d.items
      ?.map((i: any) => i.product + " " + (i.unit || ""))
      .join(", ");
    if (d.items)
      d.items = d.items.map((i: any) => ({
        product: i.product,
        qty: i.qty || 0,
        unit: i.unit,
        price: i.price,
      }));
    file({ ...parsed, units, type: f.type });
    edit([d]);
    open("edit");
  };
  const navButton = ([name, Icon]: [string, typeof LayoutDashboard]) => (
    <button
      key={name}
      className={page === name ? "active" : ""}
      onClick={() => go(name)}
    >
      <Icon />
      {t(name)}
    </button>
  );
  const rows = (es: Entry[]) =>
    es.length ? (
      es.map((e) => {
        const k = base(e),
          out = ["purchase", "expense", "pay"].includes(k) !== e.total < 0;
        const Icon =
          k === "sale"
            ? ShoppingBag
            : k === "purchase"
              ? ShoppingCart
              : k === "expense"
                ? Wallet
                : Coins;
        return (
          <button
            key={e.id}
            className={"listRow " + (toast?.id === e.id ? "fresh" : "")}
            onClick={() => inspect(e)}
          >
            <span className={"icon " + k}>
              <Icon />
            </span>
            <span className="grow">
              <b>{e.party || e.category || t(k === "sale" ? "walk" : k)}</b>
              <small>
                {t(e.kind)} ·{" "}
                {e.items.map((l) => l.product).join(", ") || e.note || e.date}
              </small>
            </span>
            <span className="date">
              {e.date === data.today ? t("today") : e.date}
            </span>
            <span className={"tag " + (e.paid ? "" : "credit")}>
              {t(e.paid ? e.method : "credit")}
            </span>
            <b className={"amount " + (out ? "out" : "")}>
              {out ? "−" : "+"}
              {money(Math.abs(e.total))}
            </b>
            <ChevronRight className="chev" />
          </button>
        );
      })
    ) : (
      <p>{t("empty")}</p>
    );
  const peopleRows = (ps: Person[]) =>
    ps.length ? (
      ps.map((p) => (
        <button key={p.name} className="listRow" onClick={() => profile(p)}>
          <span className="avatar">{p.name[0]}</span>
          <span className="grow">
            <b>{p.name}</b>
            <small>{p.overdue ? t("overdue") : t(p.role + "s")}</small>
          </span>
          <b>{money(p.balance)}</b>
          <ChevronRight />
        </button>
      ))
    ) : (
      <p>{t("empty")}</p>
    );
  const productRows = (ps: Product[]) =>
    ps.length ? (
      ps.map((p) => (
        <button key={p.name} className="listRow" onClick={() => detail(p)}>
          <span className={"icon " + (p.low >= p.stock ? "expense" : "sale")}>
            <Package />
          </span>
          <span className="grow">
            <b>{p.name}</b>
            <small>
              {p.category} · {money(p.price)}
            </small>
          </span>
          {!!p.need && (
            <small>
              {t("need")} {p.need / 1000}
            </small>
          )}
          <b>
            {p.stock / 1000} {p.unit}
          </b>
          <ChevronRight />
        </button>
      ))
    ) : (
      <p>{t("empty")}</p>
    );
  const title = (label: string, p: string, f = "") => (
    <div className="spread">
      <h3>{t(label)}</h3>
      <button className="link" onClick={() => go(p, f)}>
        {t("view")}
        <ArrowRight size={16} />
      </button>
    </div>
  );
  const attention = (
    <>
      {trend !== null && (
        <button className="notice" onClick={() => go("reports")}>
          <ChartColumn />
          <span>
            <b>
              {t("sales")} {trend > 0 ? "+" : ""}
              {trend}%
            </b>
            <small>
              {t("week")} · {t("previous")} {money(priorWeek)}
            </small>
          </span>
          <ChevronRight />
        </button>
      )}
      {low.length > 0 && (
        <button
          className="notice amber"
          onClick={() => go("stock", "lowStock")}
        >
          <Package />
          <span>
            <b>
              {t("lowStock")} · {low.length}
            </b>
            <small>
              {low
                .slice(0, 3)
                .map((p) => p.name)
                .join(", ")}
            </small>
          </span>
          <ChevronRight />
        </button>
      )}
      {overdue.length > 0 && (
        <button className="notice rose" onClick={() => go("people", "overdue")}>
          <Clock3 />
          <span>
            <b>
              {t("overdue")} · {overdue.length}
            </b>
            <small>
              {overdue
                .slice(0, 2)
                .map((p) => p.name)
                .join(", ")}
            </small>
          </span>
          <ChevronRight />
        </button>
      )}
      {expiring.map((p) => (
        <button key={p.name} className="notice amber" onClick={() => detail(p)}>
          <TriangleAlert />
          {p.name} · {p.expiry}
        </button>
      ))}
      {reminders.map((e) => (
        <button
          key={e.id}
          className="notice"
          onClick={() =>
            e.monthly
              ? create("expense", {
                  category: e.category,
                  amount: e.total / 100,
                })
              : inspect(e)
          }
        >
          <Bell />
          {e.note || e.category} {e.party}
        </button>
      ))}
      {trend === null &&
        !low.length &&
        !overdue.length &&
        !reminders.length &&
        !expiring.length && <p>{t("empty")}</p>}
    </>
  );
  const find = (...s: (string | null)[]) =>
    s.some((v) => v?.toLowerCase().includes(search.toLowerCase()));
  const filtered = financials.filter(
    (e) =>
      (!filter || filter === base(e) || filter === e.method) &&
      find(
        e.party,
        e.category,
        e.note,
        e.kind,
        e.date,
        e.invoice,
        ...e.items.map((i) => i.product),
      ),
  );
  const searchBar = (options: string[]) => (
    <>
      <div className="row search">
        <Search />
        <input
          value={search}
          placeholder={t("search")}
          onChange={(e) => query(e.target.value)}
        />
      </div>
      <div className="row wrap">
        {["", ...options].map((o) => (
          <button
            key={o}
            className={"pill " + (filter === o ? "active" : "")}
            onClick={() => choose(o)}
          >
            {t(o || "all")}
          </button>
        ))}
      </div>
    </>
  );
  const home = (
    <>
      <section className="hero">
        <Store />
        <div className="heroBody">
          <h2>{t("help")}</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(prompt);
            }}
          >
            <AudioLines />
            <input
              aria-label={t("ask")}
              placeholder={t("ask")}
              value={prompt}
              onChange={(e) => type(e.target.value)}
            />
            <button aria-label={t("send")} disabled={!prompt.trim()}>
              <Send />
            </button>
          </form>
          <button className="speak" onClick={() => assistant(true)}>
            <Mic />
            {t("tap")}
          </button>
          <div className="sound">
            {Array.from({ length: 24 }, (_, i) => (
              <i
                style={{
                  height:
                    4 + Math.abs(Math.sin(i * 0.6) * Math.sin(i * 0.23)) * 19,
                }}
                key={i}
              />
            ))}
          </div>
        </div>
      </section>
      <section className="actions">
        {Object.entries(actions).map(([k, Icon], i) => (
          <button
            key={k}
            onClick={() => (i === 3 ? open("scan") : create(kinds[i]))}
          >
            <span className={"icon " + kinds[i]}>
              <Icon />
            </span>
            {k === "bought" && lang === "en" ? (
              <span className="purchaseLabel">
                <span className="actionPrefix">New </span>purchase
              </span>
            ) : (
              t(k)
            )}
            <ChevronRight className="chev" />
          </button>
        ))}
      </section>
      <section className="metrics">
        {[
          {
            key: "todaySales",
            value: now.sales,
            values: points.map((p) => p.sales),
            color: "#14967a",
            Icon: IndianRupee,
          },
          {
            key: "received",
            value: now.received,
            values: points.map((p) => p.received),
            color: "#5486d7",
            Icon: ArrowDownLeft,
          },
          {
            key: "pending",
            value: pending,
            values: points.map(
              (p) =>
                pending -
                sum(
                  records.filter(
                    (e) =>
                      e.date > p.date && ["sale", "collect"].includes(base(e)),
                  ),
                  (e) => (base(e) === "collect" ? -e.paid : e.total - e.paid),
                ),
            ),
            color: "#d78c31",
            Icon: HandCoins,
          },
        ].map(({ key, value, values, color, Icon }, i) => (
          <button
            key={key}
            onClick={() =>
              go(
                i === 2 ? "people" : "reports",
                i === 2 ? "customers" : "today",
              )
            }
          >
            <span className="row">
              <Icon color={color} />
              {t(key)}
            </span>
            <strong key={value}>{money(value)}</strong>
            <Spark values={values} color={color} />
          </button>
        ))}
      </section>
      <div className="split">
        <section className="panel">
          {title("recent", "records")}
          {rows(financials.slice(0, 5))}
        </section>
        <div>
          <section className="panel">
            <h3>{t("attention")}</h3>
            {attention}
          </section>
          <section className="panel">
            {title("forecast", "stock", "forecast")}
            {productRows(products.filter((p) => p.need).slice(0, 2))}
          </section>
        </div>
      </div>
    </>
  );

  const invoice = entry && (
    <div className="invoice">
      <h2>{user.shop}</h2>
      <p>{user.type}</p>
      <hr />
      <div className="spread">
        <h3>
          {t(entry.kind)} #{entry.invoice || entry.id}
        </h3>
        {entry.date}
      </div>
      <b>{entry.party || entry.category}</b>
      {entry.items.map((l, i) => (
        <p key={i} className="spread">
          {l.product}
          <span>
            {l.qty / 1000} × {money(l.price)}
          </span>
        </p>
      ))}
      <p>{entry.note}</p>
      <hr />
      {(["discount", "tax", "total", "paid"] as const).map((k) => (
        <p key={k} className="spread">
          {t(k)}
          {k === "paid" ? " · " + t(entry.paid ? entry.method : "credit") : ""}
          <b>{money(entry[k])}</b>
        </p>
      ))}
      <h3 className="spread">
        {t("balance")} {money(entry.total - entry.paid)}
      </h3>
      <p>{entry.due}</p>
      <div className="row wrap">
        <button className="primary" onClick={() => print()}>
          <Printer />
          {t("print")}
        </button>
        {financial(entry) &&
          !entry.ref &&
          !records.some((e) => e.ref === entry.id) && (
            <>
              <button onClick={() => reverse(entry)}>
                <Undo2 />
                {t("reverse")}
              </button>
              {["sale", "purchase"].includes(entry.kind) && (
                <button onClick={() => reverse(entry, "return")}>
                  {t("return")}
                </button>
              )}
              <button
                onClick={() => {
                  edit([
                    { kind: "reverse", ref: entry.id },
                    {
                      kind: entry.kind,
                      date: entry.date,
                      category: entry.category || undefined,
                      party: entry.party || undefined,
                      method: entry.method,
                      paid: entry.items.length ? entry.paid / 100 : undefined,
                      amount: entry.items.length
                        ? undefined
                        : entry.total / 100,
                      note: entry.note || undefined,
                      invoice: entry.invoice || undefined,
                      due: entry.due || undefined,
                      tax: entry.tax / 100,
                      discount: entry.discount / 100,
                      items: entry.items.length
                        ? entry.items.map((i) => ({
                            qty: i.qty / 1000,
                            price: i.price / 100,
                            product: i.product,
                          }))
                        : undefined,
                    },
                  ]);
                  open("edit");
                }}
              >
                {t("edit")}
              </button>
            </>
          )}
      </div>
    </div>
  );
  const statement =
    person && records.filter((e) => e.party === person.name && financial(e));
  const reminder =
    person &&
    [
      lang === "mr" ? "नमस्कार" : lang === "hi" ? "नमस्ते" : "Hello",
      person.name + ",",
      money(person.balance),
      lang === "mr"
        ? "बाकी आहेत. कृपया सोयीनुसार पैसे द्या. धन्यवाद!"
        : lang === "hi"
          ? "बाकी हैं। कृपया जल्द भुगतान करें। धन्यवाद!"
          : "is pending. Please pay when convenient. Thank you!",
      user.shop,
    ].join(" ");
  const account = person && statement && (
    <>
      <h2>{person.name}</h2>
      <p>{person.alias}</p>
      <h3>
        {t("balance")} · {money(person.balance)}
      </h3>
      <div className="row wrap">
        {person.balance > 0 && (
          <button
            className="primary"
            onClick={() =>
              create(person.role === "customer" ? "collect" : "pay", {
                party: person.name,
              })
            }
          >
            {t(person.role === "customer" ? "collect" : "pay")}
          </button>
        )}
        <button
          onClick={() =>
            create(person.role === "customer" ? "sale" : "purchase", {
              party: person.name,
            })
          }
        >
          {t(person.role === "customer" ? "sale" : "purchase")}
        </button>
        <button onClick={() => print()}>{t("print")}</button>
        <button onClick={() => download(statement)}>CSV</button>
      </div>
      {person.role === "customer" && person.balance > 0 && (
        <div className="review">
          <p>{reminder}</p>
          <button
            onClick={() =>
              run(async () => {
                await navigator.clipboard.writeText(reminder!);
                error("✓");
              })
            }
          >
            {t("copy")}
          </button>
          <button
            onClick={() =>
              create("reminder", { party: person.name, note: reminder! })
            }
          >
            {t("reminder")}
          </button>
        </div>
      )}
      {person.open.map((e) => (
        <p key={e.id}>
          #{e.id} · {money(e.left)} {e.due}
        </p>
      ))}
      {rows(statement)}
    </>
  );
  const movement =
    product &&
    records.filter((e) => e.items.some((i) => i.product === product.name));
  const item = product && movement && (
    <>
      <h2>
        {product.name} · {product.stock / 1000} {product.unit}
      </h2>
      <p>
        {product.alias} · {product.category} {product.expiry}
      </p>
      <p>
        {t("cost")} {product.cost === null ? "—" : money(product.cost)} ·{" "}
        {t("price")} {money(product.price)}
      </p>
      <div className="row wrap">
        <button
          className="primary"
          onClick={() =>
            create("purchase", {
              items: [
                {
                  product: product.name,
                  qty: Math.ceil((product.need || 1000) / 1000),
                  price: product.cost ? product.cost / 100 : undefined,
                },
              ],
            })
          }
        >
          {t("purchase")}
        </button>
        <button onClick={() => create("adjust", { name: product.name })}>
          {t("adjust")}
        </button>
        <button
          onClick={() =>
            create("update", {
              name: product.name,
              unit: product.unit,
              category: product.category || undefined,
              alias: product.alias || undefined,
              cost: product.cost === null ? undefined : product.cost / 100,
              price: product.price / 100,
              low: product.low / 1000,
              expiry: product.expiry || undefined,
            })
          }
        >
          {t("update")}
        </button>
      </div>
      <div className="review">
        <b>
          {t("next")} ·{" "}
          {product.next === null
            ? t("unknown")
            : product.next / 1000 + " " + product.unit}
        </b>
        <p>{t("basis")}</p>
        {!!product.need && (
          <b>
            {t("need")} {product.need / 1000} {product.unit}{" "}
            {product.budget !== null && money(product.budget)}
          </b>
        )}
      </div>
      <h3>{t("purchases")}</h3>
      {movement
        .filter((e) => e.kind === "purchase")
        .slice(0, 5)
        .map((e) => (
          <p key={e.id}>
            {e.party} · {e.date} ·{" "}
            {money(e.items.find((i) => i.product === product.name)!.price)}
          </p>
        ))}
      {rows(movement)}
    </>
  );
  const cards = answer?.cards?.map((c: any, i: number) => (
    <section className="review" key={i}>
      {c.totals && <Metrics stats={c.totals} t={t} />}
      {c.previous && (
        <>
          <p>
            {c.from} — {c.to}
          </p>
          <Bars
            values={[
              [t("sales"), c.totals.sales],
              [t("previous"), c.previous.sales],
            ]}
          />
        </>
      )}
      {c.view === "expenses" && (
        <Bars values={Object.entries(c.totals.categories)} />
      )}
      {c.people && peopleRows(c.people)}
      {c.products && productRows(c.products)}
      {c.rows && rows(c.rows)}
      {c.points?.length > 1 && <Daily points={c.points} t={t} />}
      {c.view === "expenses" && <Pie values={c.totals.categories} />}
      {c.rows?.length > 0 && (
        <button onClick={() => download(c.rows)}>CSV</button>
      )}
    </section>
  ));
  const reviewPanel = preview && (
    <>
      <Review t={t} preview={preview} />
      <div className="footer">
        <button
          onClick={() => open("edit")}
          disabled={
            drafts.some((d) => d.kind === "return") ||
            (drafts.length === 1 && drafts[0].kind === "reverse")
          }
        >
          {t("edit")}
        </button>
        <button className="primary" disabled={busy} onClick={confirm}>
          <Check />
          {t("confirm")}
        </button>
      </div>
    </>
  );
  const settings = (
    <div className="settings">
      <h2>{user.shop}</h2>
      <p>
        {user.owner} · {user.type}
      </p>
      {languageMenu}
      <p>{t("privacy")}</p>
      {!data.ai && <p className="warn">{t("AI")}</p>}
      {user.demo === 1 && (
        <>
          <button onClick={() => go("faculty")}>
            <NotebookText />
            Faculty demo
          </button>
          <button onClick={() => open("reset")}>
            <RotateCcw />
            {t("reset")}
          </button>
        </>
      )}
      <button onClick={() => session("logout")}>
        <LogOut />
        {t("logout")}
      </button>
    </div>
  );
  return (
    <>
      <aside>
        {logo}
        <nav>{Object.entries(nav).map(navButton)}</nav>
        <button className="assistantButton" onClick={() => assistant()}>
          <AudioLines />
          {t("assistant")}
        </button>
        <div className="bottom">
          <button onClick={() => open("settings")}>
            <Settings />
            {t("settings")}
          </button>
          <button className="shop" onClick={() => open("settings")}>
            <span className="icon sale">
              <Shop />
            </span>
            <span>
              <b>{user.shop}</b>
              <small>{user.demo ? t("demo") : user.type}</small>
            </span>
            <ChevronRight />
          </button>
        </div>
      </aside>
      <main className="workspace">
        <div className="content">
          <header>
            <div>
              <h1>
                {page === "home"
                  ? t("hello") + ", " + user.owner + "!"
                  : page === "faculty"
                    ? "Faculty demo"
                    : t(page)}
              </h1>
              <p>
                {user.shop}{" "}
                <span>
                  ·{" "}
                  {new Date(data.today).toLocaleDateString(lang + "-IN", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  })}
                </span>
              </p>
            </div>
            <div className="row">
              {languageMenu}
              <button
                className="bell"
                aria-label={t("attention")}
                onClick={() => open("attention")}
              >
                <Bell />
                {low.length +
                  overdue.length +
                  reminders.length +
                  expiring.length >
                  0 && <i />}
              </button>
              <button
                className="avatar"
                aria-label={t("settings")}
                onClick={() => open("settings")}
              >
                {user.owner[0]}
              </button>
            </div>
          </header>
          {!modal && alert}
          {page === "home" ? (
            home
          ) : page === "reports" ? (
            <Reports data={data} t={t} initial={filter || "week"} />
          ) : page === "faculty" ? (
            <Faculty data={data} />
          ) : (
            <section className="panel">
              <div className="spread wrap">
                <h3>{t(page)}</h3>
                <div className="row">
                  {page === "records" && (
                    <button onClick={() => download(filtered)}>CSV</button>
                  )}
                  <button
                    className="primary"
                    onClick={() =>
                      page === "stock" ? create("product") : open("new")
                    }
                  >
                    <Plus />
                    {t(page === "stock" ? "product" : "new")}
                  </button>
                </div>
              </div>
              {page === "records" && (
                <>
                  {searchBar([
                    "sale",
                    "purchase",
                    "expense",
                    "collect",
                    "pay",
                    "UPI",
                    "Cash",
                  ])}
                  {rows(filtered.slice(0, limit))}
                  {filtered.length > limit && (
                    <button className="link" onClick={() => more(limit + 40)}>
                      {t("more")}
                    </button>
                  )}
                </>
              )}
              {page === "people" && (
                <>
                  {searchBar(["customers", "suppliers", "overdue"])}
                  {peopleRows(
                    people.filter(
                      (p) =>
                        (!filter ||
                          (filter === "overdue"
                            ? p.overdue
                            : filter === p.role + "s")) &&
                        find(p.name, p.alias),
                    ),
                  )}
                </>
              )}
              {page === "stock" && (
                <>
                  {searchBar(["lowStock", "forecast"])}
                  {filter === "forecast" && <p>{t("basis")}</p>}
                  {productRows(
                    (filter === "lowStock"
                      ? low
                      : filter === "forecast"
                        ? products.filter((p) => p.need)
                        : products
                    ).filter((p) => find(p.name, p.alias, p.category)),
                  )}
                </>
              )}
            </section>
          )}
          {page !== "home" && (
            <button
              className="floating"
              aria-label={t("assistant")}
              onClick={() => assistant(true)}
            >
              <Mic />
            </button>
          )}
        </div>
      </main>
      <nav className="mobile">
        {Object.entries(nav).slice(0, 2).map(navButton)}
        <button onClick={() => assistant()}>
          <Mic />
          {t("assistant")}
        </button>
        {navButton(["stock", Package])}
        <button onClick={() => open("more")}>
          <Menu />
          {t("more")}
        </button>
      </nav>
      {toast && (
        <div className="toast">
          <Check />
          {t("saved")} {toast.total ? money(toast.total) : toast.category}
          {financial(toast) && !toast.ref && (
            <button onClick={() => reverse(toast)}>{t("reverse")}</button>
          )}
        </div>
      )}
      <dialog
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault();
          if (!busy) close();
        }}
        className={scan ? "scanning" : ""}
      >
        <div className="dialogHead">
          <h2>
            {t(
              modal === "edit" && drafts.length === 1 ? drafts[0].kind : modal,
            )}
          </h2>
          {languageMenu}
          <button aria-label={t("cancel")} disabled={busy} onClick={close}>
            <X />
          </button>
        </div>
        {busy && <p className="loading">{t("wait")}</p>}
        {alert}
        {modal === "settings" && settings}
        {modal === "reset" && (
          <>
            <p>{t("reset")}?</p>
            <button
              className="primary"
              onClick={() => session("reset", { confirm: true })}
            >
              {t("reset")}
            </button>
          </>
        )}
        {modal === "more" && (
          <div className="settings">
            {navButton(["people", Users])}
            {navButton(["reports", ChartColumn])}
            <button onClick={() => open("settings")}>
              <Settings />
              {t("settings")}
            </button>
          </div>
        )}
        {modal === "new" && (
          <div className="fields">
            {kinds.map((k) => (
              <button className="pill" key={k} onClick={() => create(k)}>
                {t(k)}
              </button>
            ))}
          </div>
        )}
        {modal === "attention" && attention}
        {modal === "invoice" && invoice}
        {modal === "people" && account}
        {modal === "stock" && item}
        {modal === "scan" && (
          <>
            <p>{t(data.ai ? "ocr" : "AI")}</p>
            {data.ai && user.demo === 1 && (
              <button
                className="demo"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const blob = await (
                      await fetch("/samples/supplier-bill.png")
                    ).blob();
                    await upload(
                      new File([blob], "sample.png", { type: "image/png" }),
                    );
                  })
                }
              >
                <ScanLine />
                {t("sample")}
              </button>
            )}
            {data.ai &&
              ["upload", "camera"].map((key, i) => (
                <label className="upload" key={key}>
                  {i ? <Camera /> : <FileUp />}
                  {t(key)}
                  <input
                    type="file"
                    disabled={busy}
                    accept={
                      i ? "image/*" : "image/png,image/jpeg,application/pdf"
                    }
                    capture={i ? "environment" : undefined}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void run(() => upload(f));
                      e.target.value = "";
                    }}
                  />
                </label>
              ))}
            <button className="primary" onClick={() => create("purchase")}>
              {t("purchase")}
            </button>
          </>
        )}
        {modal === "review" && reviewPanel}
        {modal === "edit" && (
          <div className={scan ? "docgrid" : ""}>
            {scan && (
              <div>
                <h3>{t("check")}</h3>
                {scan.type === "application/pdf" ? (
                  <iframe title={t("invoice")} src={url} />
                ) : (
                  <img src={url} />
                )}
                <p>{[scan.business, scan.units].filter(Boolean).join(" · ")}</p>
                {!!scan.uncertain.length && (
                  <p className="warn">{scan.uncertain.join(", ")}</p>
                )}
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void prepare(drafts);
              }}
            >
              <Editor
                t={t}
                data={data}
                drafts={drafts}
                change={edit}
                scan={!!scan}
              />
              <div className="footer">
                <button type="button" onClick={close}>
                  {t("cancel")}
                </button>
                {data.ai && (
                  <button
                    type="button"
                    onClick={() => {
                      review(undefined);
                      respond(undefined);
                      assistant(true);
                    }}
                  >
                    <Mic />
                  </button>
                )}
                <button className="primary" disabled={busy}>
                  {t("review")}
                  <ArrowRight />
                </button>
              </div>
            </form>
          </div>
        )}
        {modal === "assistant" && (
          <>
            {!data.ai && <p className="warn">{t("AI")}</p>}
            <Suspense fallback={<p>{t("wait")}</p>}>
              <Voice
                lang={lang}
                t={t}
                cloud={data.voice}
                initial={initial}
                busy={busy}
                send={ask}
                reply={answer?.reply}
                canContinue={!preview}
              />
            </Suspense>
            {answer && (
              <>
                <p>
                  <b>{answer.text}</b>
                </p>
                <p>{answer.reply}</p>
                {cards}
              </>
            )}
            {reviewPanel}
            {!preview && drafts.length > 0 && (
              <button className="primary" onClick={() => open("edit")}>
                {t("edit")}
              </button>
            )}
            {!preview &&
              data.ai &&
              ["compare", "who", "what"].map((k) => (
                <button
                  key={k}
                  disabled={busy}
                  className="suggestion"
                  onClick={() => ask(t(k))}
                >
                  {t(k)}
                  <ArrowUpRight />
                </button>
              ))}
            {!data.ai && (
              <button className="primary" onClick={() => open("new")}>
                {t("new")}
              </button>
            )}
            <p>
              <small>{t("privacy")}</small>
            </p>
          </>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
