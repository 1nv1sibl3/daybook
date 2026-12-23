import {
  BlobNotFoundError,
  BlobPreconditionFailedError,
  get,
  head,
  put,
} from "@vercel/blob";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync, gunzipSync } from "node:zlib";
import type { DatabaseSync } from "node:sqlite";
import { connect, open } from "./migrate.ts";

type Snapshot = { etag: string; bytes: Buffer };
export interface Store {
  read: (path: string, forUpdate?: boolean) => Promise<Snapshot | null>;
  write: (path: string, bytes: Buffer, etag?: string) => Promise<void>;
}
export class Conflict extends Error {}
export function blobStore(sdk = { get, head, put }): Store {
  return {
    async read(path, forUpdate) {
      // The download can carry an HTTP representation ETag. Conditional PUT
      // needs the object metadata ETag. Read it BEFORE uncached bytes so a
      // concurrent change can only fail the PUT, never authorize stale bytes.
      let version: string | undefined;
      if (forUpdate) {
        try {
          version = (await sdk.head(path)).etag;
        } catch (e) {
          if (e instanceof BlobNotFoundError) return null;
          throw e;
        }
        if (!version) throw Error("Storage");
      }
      const file = await sdk.get(path, {
        access: "private",
        useCache: false,
        headers: { "accept-encoding": "identity" },
      });
      if (!file) {
        if (version) throw Error("Storage");
        return null;
      }
      if (file.statusCode !== 200) throw Error("Storage");
      return {
        etag: version ?? file.blob.etag,
        bytes: Buffer.from(await new Response(file.stream).arrayBuffer()),
      };
    },
    async write(path, bytes, etag) {
      try {
        await sdk.put(path, bytes, {
          access: "private",
          addRandomSuffix: false,
          contentType: "application/octet-stream",
          allowOverwrite: !!etag,
          ...(etag ? { ifMatch: etag } : {}),
        });
      } catch (err) {
        if (err instanceof BlobPreconditionFailedError) throw new Conflict();
        throw err;
      }
    },
  };
}
const privateBlobs = blobStore();

export const hosted =
  process.env.VERCEL === "1" || process.env.DAYBOOK_STORAGE === "blob";
// The Blob SDK obtains the short-lived OIDC token at request time.
export function configured(env: NodeJS.ProcessEnv = process.env) {
  return (
    !hosted ||
    !!(env.BLOB_STORE_ID?.trim() || env.BLOB_READ_WRITE_TOKEN?.trim())
  );
}

type Mode = "read" | "create" | "update" | "ask";
type Work<T> = (db: DatabaseSync) => T | Promise<T>;

// Temporary databases are private to one request. A write is acknowledged only
// after the original snapshot's version has been conditionally replaced.
export async function withSnapshot<T>(
  store: Store,
  id: string,
  mode: Mode,
  work: Work<T>,
): Promise<T> {
  const namespace = process.env.VERCEL_ENV === "preview" ? "preview" : "main";
  const path = "daybook/v1/" + namespace + "/" + id + ".db.gz";
  for (let attempt = 0; attempt < 6; attempt++) {
    const original = await store
      .read(path, mode === "update" || mode === "ask")
      .catch(() => {
        throw Error("Storage");
      });
    if (original && mode === "create") throw Error("Duplicate");
    if (!original && mode !== "create" && id !== "accounts" && id !== "quota")
      throw Error("Storage");
    const scratch = mkdtempSync(join(tmpdir(), "daybook-"));
    const file = join(scratch, "working.db");
    try {
      if (original)
        writeFileSync(file, gunzipSync(original.bytes), { mode: 0o600 });
      const db = connect(file, id);
      let result: T;
      try {
        result = await work(db);
      } finally {
        db.close();
      }
      if (mode === "read") return result;
      const bytes = gzipSync(readFileSync(file), { level: 3 });
      try {
        await store.write(path, bytes, original?.etag);
        return result;
      } catch (err) {
        // A competing first writer may have created the object since our GET.
        const race =
          err instanceof Conflict ||
          (!original && (await store.read(path).catch(() => null)));
        if (!race) throw Error("Storage");
        if (mode === "ask" || mode === "create") throw Error("Expired");
      }
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }
  throw Error("Expired");
}
export async function database<T>(
  id: string,
  mode: Mode,
  work: Work<T>,
): Promise<T> {
  if (hosted) {
    if (!configured()) throw Error("Storage");
    return withSnapshot(privateBlobs, id, mode, work);
  }
  const db = open(id);
  try {
    return await work(db);
  } finally {
    db.close();
  }
}
