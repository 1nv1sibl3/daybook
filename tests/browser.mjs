import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("tmp", { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "chrome",
  headless: true,
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") console.log(msg.text());
  });
  const button = (s) =>
    page.getByRole("button", { name: s, exact: true }).first();
  await page.goto(process.env.URL || "http://127.0.0.1:4173/");
  await button("Demo shop").waitFor();
  assert.equal(await page.locator("input[name=invite]").count(), 0);
  await page.screenshot({ path: "tmp/gate.png", animations: "disabled" });
  await button("Demo shop").click();
  await button("New sale").waitFor();
  for (const width of [1366, 390, 360, 430, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: width < 800 ? 844 : 900 });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: "tmp/" + width + ".png",
      animations: "disabled",
    });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await button("New sale").click();
  const dialog = page.locator("dialog");
  await dialog.locator("input[list=customer]").fill("Ramesh Patil");
  await dialog.locator("input[list=products]").fill("Sugar");
  await dialog.locator(".line input").nth(1).fill("5");
  await dialog.getByLabel("Paid").fill("100");
  await dialog.getByLabel("Payment method").selectOption("UPI");
  await page.screenshot({ path: "tmp/form.png" });
  await button("Review entry").click();
  await button("Confirm & save").waitFor();
  await page.screenshot({ path: "tmp/review.png", animations: "disabled" });
  await button("Confirm & save").click();
  await page.locator(".toast").waitFor();
  await page.reload();
  await page.locator(".listRow").first().click();
  assert.match(await dialog.innerText(), /125/);
  await button("Cancel").click();
  await button("More options").click();
  await button("Ledger").click();
  await page.locator(".search input").fill("Ramesh");
  await page.locator(".listRow").first().click();
  await button("Receive payment").click();
  await dialog.getByLabel("Amount").fill("50");
  await button("Review entry").click();
  await button("Confirm & save").click();
  await page.locator(".toast").waitFor();
  await button("Inventory").click();
  await button("Restock plan").click();
  await page.locator(".listRow").first().click();
  await button("Cancel").click();
  await button("More options").click();
  await button("Reports").click();
  await button("This month").click();
  await button("Home").click();
  await page.locator("header select").selectOption("mr");
  await page.screenshot({ path: "tmp/mr.png", animations: "disabled" });
  await page.locator("header select").selectOption("hi");
  await page.screenshot({ path: "tmp/hi.png", animations: "disabled" });
  await page.locator("header select").selectOption("en");
  await button("Scan bill").click();
  if (process.env.LIVE_GEMINI === "1") {
    await button("Scan a sample bill").click();
    await button("Review entry").waitFor({ timeout: 40000 });
    await page.screenshot({ path: "tmp/ocr.png", animations: "disabled" });
    await button("Review entry").click();
    await button("Confirm & save").waitFor();
    assert.match(await dialog.innerText(), /1,080/);
    await button("Confirm & save").click();
    await page.locator("dialog").waitFor({ state: "hidden" });
    await button("Scan bill").click();
    await button("Scan a sample bill").click();
    await dialog.getByText("Already exists").waitFor();
  } else {
    await dialog.getByText("Purchase", { exact: true }).waitFor();
  }
  await button("Cancel").click();
  await button("Assistant").click();
  await dialog.locator(".orb").waitFor();
  await dialog.locator('button[aria-label="Audio"]').click();
  await button("What were our sales till date?").click();
  await dialog.getByText(/Total sales through .*₹/).waitFor();
  if (process.env.LIVE_GEMINI === "1") {
    const turn = async (text, total, due) => {
      const response = page.waitForResponse(
        (r) => r.url().endsWith("/api/ask"),
        { timeout: 95000 },
      );
      await dialog.locator(".voice form input").fill(text);
      await dialog.locator(".voice form button").click();
      const result = await (await response).json();
      const change = result.preview?.changes;
      assert.equal(
        change?.length,
        1,
        "Expected one sale proposal. " +
          (result.error || result.warning || result.reply),
      );
      assert.equal(change[0].entry.party, "Ramesh Patil");
      assert.equal(change[0].entry.total, total);
      assert.equal(change[0].balance[1] - change[0].balance[0], due);
      await dialog
        .locator(".review h2")
        .filter({ hasText: "₹" + total / 100 })
        .waitFor();
    };
    await turn(
      "रमेश पाटीलला आज पाच किलो साखर ४५ रुपये प्रति किलो दराने विकली. १०० रुपये UPI ने मिळाले.",
      22500,
      12500,
    );
    await turn(
      "Actually make that 3 kg instead of 5, same rate and same payment.",
      13500,
      3500,
    );
    await button("Confirm & save").click();
    await dialog.waitFor({ state: "hidden" });
    await page.reload();
    await page.locator(".listRow").first().click();
    assert.match(await dialog.innerText(), /₹35\b/);
    console.log(
      "Live Marathi sale, follow-up correction, confirmation and persistence passed",
    );
  }
  await button("Cancel").click();
  await page.goto(new URL("/faculty", page.url()).href);
  await page.locator("table").waitFor();
  console.log(await page.locator(".panel p").allTextContents(), errors);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
