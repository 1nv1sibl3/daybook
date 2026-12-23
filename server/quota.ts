import type { DatabaseSync } from "node:sqlite";
import { check } from "./book.ts";

// Reserve each provider call, including tool follow-ups. Rolling 24 hours.
export function reserveCall(
  db: DatabaseSync,
  now = Date.now(),
  minute = 12,
  day = 450,
) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS model_usage(at INTEGER NOT NULL); BEGIN IMMEDIATE",
  );
  try {
    db.prepare("DELETE FROM model_usage WHERE at<=?").run(now - 86400000);
    const counts = db
      .prepare(
        "SELECT count(*) AS daily,count(*) FILTER (WHERE at>?) AS recent FROM model_usage",
      )
      .get(now - 60000) as { daily: number; recent: number };
    check(counts.daily < day && counts.recent < minute, "Quota");
    db.prepare("INSERT INTO model_usage VALUES(?)").run(now);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
