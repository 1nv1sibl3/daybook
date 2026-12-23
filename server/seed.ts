import { open } from "./migrate.ts";
import { Book } from "./book.ts";
import { today, shift } from "../src/types.ts";
import { pathToFileURL } from "node:url";
export function seed(book: Book) {
  let state = 39;
  const rand = (n: number) =>
    Math.floor(((state = (state * 16807) % 2147483647) / 2147483647) * n);
  const names =
    "Sugar,Rice,Milk,Maggi,Tea,Atta,Toor dal,Sunflower oil,Salt,Coffee,Biscuits,Poha,Paneer,Onion,Potato,Tomato,Bread,Butter,Curd,Chana dal,Moong dal,Besan,Soap,Shampoo,Toothpaste,Detergent,Banana,Apple,Peanuts,Jaggery,Ghee,Mustard,Jeera,Turmeric,Chilli powder,Black pepper,Garlic,Semolina,Coconut oil,Soya chunks,Honey,Masala".split(
      ",",
    );
  const rates = [
    45, 68, 32, 15, 120, 48, 150, 155, 25, 99, 30, 55, 95, 36, 32, 42, 45, 60,
    40, 95, 130, 80, 36, 110, 98, 120, 65, 180, 115, 65, 620, 42, 70, 35, 48,
    80, 190, 55, 240, 55, 140, 60,
  ];
  const customers =
    "Ramesh Patil,Raju More,Sunita Joshi,Amit Shah,Amit Pawar,Neha Kulkarni,Vijay Shinde,Kavita Rao,Sharma Ji,Deepak Kale,Meera Singh,Anil Mali,Sonal Desai,Prakash Jadhav,Sachin Naik,Lata Jain,Nikhil Sane,Manoj Bhosale,Rahul Yadav,Pooja Kulkarni,Anita Gupta,Rohit Kadam".split(
      ",",
    );
  const suppliers = [
    "Patil Traders",
    "Sai Dairy",
    "Joshi Foods",
    "Pune Wholesale",
    "Shiv Market",
  ];
  book.atomic(() => {
    const start = shift(today(), -83);
    customers.forEach((name, i) =>
      book.post({
        kind: "customer",
        name,
        date: start,
        alias: ["रमेश", "राजू", "सुनीता"][i],
      }),
    );
    suppliers.forEach((name) =>
      book.post({ kind: "supplier", name, date: start }),
    );
    names.forEach((name, i) =>
      book.post({
        kind: "product",
        name,
        alias: ["साखर,चीनी", "तांदूळ,चावल", "दूध", "मैगी"][i],
        date: start,
        unit: [0, 1, 5, 6, 13, 14, 15, 19, 20, 21, 27, 28, 29, 36, 37].includes(
          i,
        )
          ? "kg"
          : [7, 30, 38].includes(i)
            ? "L"
            : "pkt",
        cost: Math.round(rates[i] * 0.78),
        price: rates[i],
        low: 12,
        stock: 35,
        category: i > 21 && i < 26 ? "Household" : "Grocery",
      }),
    );
    for (let day = 0; day < 84; day++) {
      const date = shift(start, day),
        method = () => (rand(2) ? "Cash" : "UPI");
      for (const [i, p] of book.products().entries()) {
        if (day % 14 === 0 || p.stock < 12000) {
          const amount = day % 14 === 0 ? 26 : 32;
          book.post({
            kind: "purchase",
            date,
            party: suppliers[i % 5],
            method: method(),
            items: [
              {
                product: p.name,
                qty: amount,
                price: Math.round(rates[i] * (day > 56 ? 0.79 : 0.76)),
              },
            ],
            paid: rand(10) ? undefined : 0,
          });
        }
      }
      const sales =
        16 +
        rand(12) +
        (day > 60 ? 6 : 0) +
        (day % 7 === 6 ? 5 : 0) +
        (day === 49 ? 18 : 0);
      for (let i = 0; i < sales; i++) {
        const j = rand(5) ? rand(42) : rand(7),
          p = names[j],
          q = 1 + rand(5);
        const party = rand(2) ? customers[rand(customers.length)] : undefined;
        const available = book.all<{ stock: number }>(
          "SELECT stock FROM products WHERE name=?",
          p,
        )[0].stock;
        if (available < q * 1000) continue;
        const credit = party && !rand(5);
        book.post({
          kind: "sale",
          date,
          party,
          items: [{ product: p, qty: q }],
          paid: credit ? rand(2) * 10 : undefined,
          method: method(),
          due: credit ? shift(date, 10) : undefined,
        });
      }
      const debtor = book
        .people()
        .find((p) => p.role === "customer" && p.balance > 40000);
      if (debtor && day % 2 === 0)
        book.post({
          kind: "collect",
          date,
          party: debtor.name,
          method: method(),
          amount: 300,
        });
      if (day % 3 === 0 || day === 83)
        book.post({
          kind: "expense",
          date,
          category: ["Transport", "Packaging", "Electricity"][rand(3)],
          amount: day === 45 ? 4800 : 80 + rand(360),
          method: method(),
        });
    }
    for (const [i, n] of [2, 3, 10, 15, 23].entries()) {
      const p = book.products()[n];
      if (p.stock > 10000)
        book.post({
          kind: "adjust",
          name: p.name,
          stock: 3 + i - p.stock / 1000,
          note: "Physical count",
        });
    }
    book.post({
      kind: "sale",
      party: customers[5],
      items: [
        { product: "Rice", qty: 2 },
        { product: "Tea", qty: 2 },
      ],
      method: "UPI",
    });
    book.log("seed", { start, days: 84 });
  });
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const b = new Book(open("sample-" + today()));
  if (!b.version()) seed(b);
  console.log(b.version(), "entries");
}
