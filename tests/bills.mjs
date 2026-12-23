import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync("samples", { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "chrome",
  headless: true,
});
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 1050 },
  });
  for (const [name, body] of Object.entries({
    "supplier-bill": `<div>Supplier: Patil Traders</div><div>Invoice: PT782</div>
 <div>Date: 2026-09-12</div><hr/>
 <pre>Item     Qty  Unit  Rate   Amount</pre>
 <pre>Sugar      5   kg     36      180</pre>
 <pre>Rice      10   kg     52      520</pre>
 <pre>Tea        4   pkt    95      380</pre><hr/>
 <div>Total: 1080</div><div>Paid: 600</div><div>Balance: 480</div>`,
    "expense-receipt": `<div>Expense: Transport</div><div>Invoice: TR862</div><div>Date: 2026-09-13</div><hr/><p>Local delivery to shop</p><div>Total: 320</div><div>Paid: 320</div>`,
  })) {
    await page.setContent(
      `<style>body{margin:65px;font:34px/1.65 Arial;color:#111}h1{font-size:42px;color:#134e46}hr{border:1px solid #abc}pre{font:38px Consolas;margin:22px 0}footer{font:24px Arial;margin-top:46px;color:#555}</style><h1>Greenfield Market &nbsp; / &nbsp; Pune</h1>${body}<footer>Synthetic sample only · All amounts in INR</footer>`,
    );
    await page.screenshot({ path: "samples/" + name + ".png", fullPage: true });
  }
} finally {
  await browser.close();
}
