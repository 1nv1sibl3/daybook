import { groqSettings, speech } from "./speech.ts";
import express from "express";
import { z } from "zod";
import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { database, configured, hosted } from "./storage.ts";
import { Book, check, draft } from "./book.ts";
import { seed } from "./seed.ts";
import { ask, extract, validateFile } from "./agent.ts";
import { forecast, allocate } from "../src/analysis.ts";
import { today } from "../src/types.ts";
import { gzipSync } from "node:zlib";
const app = express(),
  env = process.env;
const production = hosted || env.NODE_ENV === "production";
const invite = env.TEAM_ACCESS_CODE?.trim();
function setupError() {
  const missingCode = production && (!invite || invite.length < 16);
  if (!configured()) return missingCode ? "Setup" : "Blob";
  return missingCode ? "Teamcode" : undefined;
}
const hash = (v: string | Buffer) =>
  createHash("sha256").update(v).digest("hex");
const langs = z.enum(["en", "hi", "mr"]);
const text = z.string().trim().min(1).max(160);
const decode = (v: unknown) =>
  Buffer.from(z.string().max(4050000).parse(v), "base64");
const rate = new Map<string, number[]>();
function throttle(key: string, limit: number) {
  if (rate.size > 128)
    for (const [id, times] of rate)
      if ((times.at(-1) || 0) < Date.now() - 60000) rate.delete(id);
  const times = (rate.get(key) || []).filter((t) => Date.now() - t < 60000);
  check(times.length < limit, "Limit");
  rate.set(key, [...times, Date.now()]);
}
type Owner = {
  id: string;
  owner: string;
  shop: string;
  type: string;
  demo: number;
};
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "Permissions-Policy": "camera=(self), microphone=(self), geolocation=()",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy":
      "default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob: data:; frame-src blob:; object-src 'none'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  });
  next();
});
app.get(["/healthz", "/api/healthz"], async (_req, res) => {
  res.set("Cache-Control", "no-store");
  const error = setupError();
  if (error) {
    res.status(503).json({ ok: false, error });
    return;
  }
  try {
    await database("accounts", "read", (auth) =>
      auth.prepare("SELECT 1 FROM owners LIMIT 1").get(),
    );
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false, error: "Storage" });
  }
});
app.post("/api/:action", express.json({ limit: "4mb" }), async (req, res) => {
  res.set("Cache-Control", "no-store");

  try {
    const error = setupError();
    if (error) {
      res.status(503).json({ error });
      return;
    }
    check(
      req.is("application/json") &&
        req.get("x-diary") === "1" &&
        (!req.get("origin") ||
          new URL(req.get("origin")!).host === req.get("host")),
      "Login",
    );
    const action = req.params.action,
      body = req.body,
      ip = (hosted && req.get("x-real-ip")) || req.ip || "local";
    throttle(ip, 180);
    const session = hash(
      req.headers.cookie?.match(/(?:^|; )diary=([^;]+)/)?.[1] || "",
    );
    const user = !req.headers.cookie
      ? undefined
      : await database(
          "accounts",
          "read",
          (auth) =>
            auth
              .prepare(
                "SELECT id,owners.owner,shop,type,demo FROM owners JOIN sessions ON owners.id=sessions.owner WHERE hash=? AND expires>?",
              )
              .get(session, Date.now()) as Owner | undefined,
        );
    if (user?.demo) user.shop = "Greenfield Market";
    const login = async (
      id: string,
      create?: {
        login: string | null;
        secret: string | null;
        owner: string;
        shop: string;
        type: string;
        demo: number;
      },
    ) => {
      const raw = randomBytes(32).toString("hex");
      await database("accounts", "update", (auth) => {
        auth.exec("BEGIN IMMEDIATE");
        try {
          if (create) {
            if (create.login)
              check(
                !auth
                  .prepare("SELECT id FROM owners WHERE login=?")
                  .get(create.login),
                "Duplicate",
              );
            auth
              .prepare("INSERT INTO owners VALUES(?,?,?,?,?,?,?)")
              .run(
                id,
                create.login,
                create.secret,
                create.owner,
                create.shop,
                create.type,
                create.demo,
              );
          }
          auth
            .prepare("DELETE FROM sessions WHERE hash=? OR expires<?")
            .run(session, Date.now());
          auth
            .prepare("INSERT INTO sessions VALUES(?,?,?)")
            .run(hash(raw), id, Date.now() + 86400000 * 14);
          auth.exec("COMMIT");
        } catch (e) {
          auth.exec("ROLLBACK");
          throw e;
        }
      });
      res.cookie("diary", raw, {
        sameSite: "strict",
        httpOnly: true,
        secure: production || env.SECURE_COOKIE === "1",
        maxAge: 86400000 * 14,
      });
      res.json({ ok: true });
    };
    if (action === "logout") {
      await database("accounts", "update", (auth) =>
        auth.prepare("DELETE FROM sessions WHERE hash=?").run(session),
      );
      res.clearCookie("diary");
      res.json({});
      return;
    }
    if (invite && (action === "register" || action === "demo")) {
      throttle(ip + "invite", 20);
      check(
        typeof body?.invite === "string" &&
          timingSafeEqual(
            Buffer.from(hash(body.invite.trim())),
            Buffer.from(hash(invite)),
          ),
        "Invite",
      );
    }
    if (action === "demo" || action === "reset") {
      throttle(ip + "demo", 6);
      if (action === "reset") check(user?.demo && body.confirm === true);
      check(env.ALLOW_DEMO !== "0", "Login");
      const id = crypto.randomUUID();
      await database(id, "create", (db) => seed(new Book(db)));
      await login(id, {
        login: null,
        secret: null,
        owner: "Ajay",
        shop: "Greenfield Market",
        type: "Pune, Maharashtra",
        demo: 1,
      });
      return;
    }
    if (action === "register" || action === "login") {
      throttle(ip + "login", 15);
      const account = text.parse(body.login).toLowerCase(),
        pw = z.string().min(8).max(128).parse(body.password);
      const row = await database(
        "accounts",
        "read",
        (auth) =>
          auth
            .prepare("SELECT id,secret FROM owners WHERE login=?")
            .get(account) as { id: string; secret: string } | undefined,
      );
      const id = row?.id || crypto.randomUUID();
      const key = (await promisify(scrypt)(pw, id, 64)) as Buffer;
      if (action === "register") {
        check(!row, "Duplicate");
        const profile = {
          login: account,
          secret: key.toString("hex"),
          owner: text.parse(body.owner),
          shop: text.parse(body.shop),
          type: text.parse(body.type),
          demo: 0,
        };
        await database(id, "create", () => {});
        await login(id, profile);
        return;
      } else
        check(
          row && timingSafeEqual(Buffer.from(row.secret, "hex"), key),
          "Login",
        );
      await login(id);
      return;
    }
    if (!user && action === "state") {
      res.json({ guest: true, invite: !!invite, demo: env.ALLOW_DEMO !== "0" });
      return;
    }
    check(user, "Login");
    if (action === "speech") {
      throttle(user.id, 24);
      res.json(await speech(body));
      return;
    }
    const mode =
      action === "ask"
        ? "ask"
        : action === "preview" || action === "confirm"
          ? "update"
          : "read";
    const output = await database(user.id, mode, async (db) => {
      const b = new Book(db);
      const book = b;
      if (action === "state") {
        const records = b.records(),
          products = b.products();
        const data = {
          user,
          records,
          products: forecast(records, products),
          people: allocate(records, b.people()),
          events: b.events(),
          today: today(),
          ai: !!env.GEMINI_API_KEY,
          voice: !!groqSettings(),
        };
        return data;
      }
      if (action === "preview") {
        return b.preview(
          body.drafts,
          body.document
            ? z
                .string()
                .regex(/^[a-f0-9]{64}$/)
                .parse(body.document)
            : null,
        );
      }
      if (action === "confirm") {
        return b.confirm(z.uuid().parse(body.token));
      }
      throttle(user.id, 24);
      if (action === "ask") {
        return await ask(
          book,
          z.string().min(1).max(2000).parse(body.text),
          langs.parse(body.lang),
          z
            .array(draft)
            .max(30)
            .parse(body.pending || []),
          undefined,
          body.document
            ? z
                .string()
                .regex(/^[a-f0-9]{64}$/)
                .parse(body.document)
            : undefined,
        );
      }
      if (action === "scan") {
        const bytes = decode(body.file);
        validateFile(body.type, bytes);
        const document = hash(bytes);
        check(
          !b.all(
            "SELECT token FROM previews WHERE document=? AND done=1",
            document,
          ).length,
          "Duplicate",
        );
        check(env.GEMINI_API_KEY, "AI");
        return { document, ...(await extract(body.type, bytes)) };
      }
      throw Error("Invalid");
    });
    if (action === "state" && req.acceptsEncodings("gzip"))
      res
        .type("json")
        .set("Content-Encoding", "gzip")
        .send(gzipSync(JSON.stringify(output)));
    else res.json(output);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Invalid";
    const safe = /^[A-Z][a-z]+(\|[^\n]+)?$/u.test(message)
      ? message
      : e instanceof z.ZodError
        ? "Invalid"
        : "Provider";
    const status =
      safe === "Limit" || safe === "Quota"
        ? 429
        : safe === "Storage"
          ? 503
          : safe === "Invite" || safe === "Login"
            ? 403
            : safe === "Provider"
              ? 502
              : 400;
    res.status(status).json({ error: safe });
  }
});
const invalidBody: express.ErrorRequestHandler = (err, _req, res, _next) => {
  const large = err.type === "entity.too.large";
  res.status(large ? 413 : 400).json({ error: large ? "File" : "Invalid" });
};
app.use(invalidBody);
export default app;
