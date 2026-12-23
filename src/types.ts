export const kinds = [
  "sale",
  "purchase",
  "expense",
  "collect",
  "pay",
  "product",
  "customer",
  "supplier",
  "adjust",
  "update",
  "reverse",
  "return",
  "reminder",
] as const;
export type Kind = (typeof kinds)[number];
export type Draft = {
  kind: Kind;
  date?: string;
  name?: string;
  alias?: string;
  category?: string;
  unit?: string;
  cost?: number;
  price?: number;
  stock?: number;
  low?: number;
  expiry?: string;
  party?: string;
  amount?: number;
  paid?: number;
  halfPaid?: boolean;
  method?: string;
  discount?: number;
  tax?: number;
  due?: string;
  note?: string;
  invoice?: string;
  ref?: number;
  items?: { product: string; qty: number; unit?: string; price?: number }[];
  monthly?: boolean;
};
export type Product = {
  name: string;
  alias: string;
  unit: string;
  category: string;
  cost: number | null;
  price: number;
  stock: number;
  low: number;
  expiry: string;
};
export type Person = {
  name: string;
  alias: string;
  role: string;
  balance: number;
};
export type Line = {
  product: string;
  qty: number;
  price: number;
  cost: number | null;
};
export type Entry = {
  id: number;
  kind: Kind;
  date: string;
  party: string | null;
  category: string;
  total: number;
  paid: number;
  method: string;
  due: string;
  invoice: string;
  note: string;
  discount: number;
  tax: number;
  ref: number | null;
  items: Line[];
  monthly: number;
};
export type Change = {
  entry: Entry;
  stock: { name: string; before: number; after: number }[];
  balance?: [number, number];
  duplicate: boolean;
};
export type Preview = { token: string; changes: Change[]; drafts: Draft[] };
export type Lang = "en" | "hi" | "mr";
export const money = (n: number) =>
  "₹" + (n / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const shift = (date: string, n: number) =>
  new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);
export const today = () =>
  new Date(Date.now() + 19800000).toISOString().slice(0, 10);
