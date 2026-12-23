import type { Entry } from "./types.ts";
import type { forecast, allocate } from "./analysis.ts";
export type Data = {
  user: { owner: string; shop: string; type: string; demo: number };
  ai: boolean;
  voice: { provider: "browser" | "invalid" | "groq" | "xai"; model?: string };
  today: string;
  records: Entry[];
  products: ReturnType<typeof forecast>;
  people: ReturnType<typeof allocate>;
  events: { action: string; at: string; data: any }[];
};
export async function api(action: string, body: unknown = {}) {
  const r = await fetch("/api/" + action, {
    method: "POST",
    headers: { "content-type": "application/json", "x-diary": "1" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(95000),
  });
  if (r.status === 413)
    throw Error(action === "speech" ? "Speechfile" : "File");
  const data = await r.json().catch(() => {
    throw Error("Api");
  });
  if (!r.ok) throw Error(data.error);
  return data;
}
export async function encode(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
export function download(rows: Entry[]) {
  const data = [
    [
      "ID",
      "Date",
      "Type",
      "Party",
      "Category",
      "Total INR",
      "Paid INR",
      "Method",
      "Items",
    ],
    ...rows.map((e) => [
      e.id,
      e.date,
      e.kind,
      e.party,
      e.category,
      e.total / 100,
      e.paid / 100,
      e.method,
      e.items.map((i) => i.product + " × " + i.qty / 1000).join(", "),
    ]),
  ];
  const csv = data
    .map((row) =>
      row
        .map(
          (x) =>
            '"' +
            String(x ?? "")
              .replace(/^([=+@\-\t\r])/, "'$1")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.download = "records.csv";
  a.href = URL.createObjectURL(
    new Blob(["\ufeff" + csv], { type: "text/csv" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
