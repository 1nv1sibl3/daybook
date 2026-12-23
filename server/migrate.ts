import { DatabaseSync } from "node:sqlite";
import { readFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
export const root = resolve(process.env.DATA_DIR || "data");

const schema = readFileSync(resolve("server/schema.sql"), "utf8");
export function connect(file: string, id: string) {
  const db = new DatabaseSync(file);
  db.exec("PRAGMA busy_timeout=5000");
  if (id === "accounts")
    db.exec(`CREATE TABLE IF NOT EXISTS owners(id TEXT PRIMARY KEY,login TEXT UNIQUE,secret TEXT,owner TEXT,shop TEXT,type TEXT,demo INTEGER);
 CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,owner TEXT REFERENCES owners(id),expires INTEGER);`);
  else if (id !== "quota") db.exec(schema);
  return db;
}
export function open(id: string) {
  if (id !== ":memory:") mkdirSync(root, { recursive: true });
  return connect(id === ":memory:" ? id : resolve(root, id + ".db"), id);
}
if (process.argv[1]?.endsWith("migrate.ts")) open("accounts").close();
