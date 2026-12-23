import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "chrome",
  headless: true,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 900 },
  });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = async (name) => {
    if (
      process.env.TEAM_ACCESS_CODE &&
      ["Create shop", "Demo shop"].includes(name)
    )
      await page
        .locator("input[name=invite]")
        .fill(process.env.TEAM_ACCESS_CODE);
    await page.getByRole("button", { name, exact: true }).first().click();
  };
  const dialog = page.locator("dialog");
  const save = async () => {
    await click("Review entry");
    await click("Confirm & save");
    await dialog.waitFor({ state: "hidden" });
  };
  await page.goto(process.env.URL || "http://127.0.0.1:4173/");
  await click("Create shop");
  const credentials = {
    login: crypto.randomUUID(),
    password: crypto.randomUUID(),
  };
  for (const [k, v] of Object.entries({
    owner: "Test Owner",
    shop: "Test shop",
    type: "Retail",
    ...credentials,
  }))
    await page.locator("input[name=" + k + "]").fill(v);
  await click("Create shop");
  await click("Expense");
  await dialog.getByLabel("Category").fill("Travel");
  await dialog.getByLabel("Amount").fill("240");
  await save();
  await page.locator(".listRow").first().click();
  await click("Edit");
  await dialog.getByLabel("Amount").fill("200");
  await save();
  await click("Reports");
  assert.match(await page.locator(".metricGrid").innerText(), /₹200/);
  await click("Home");
  await page.locator("header .avatar").click();
  await click("Sign out");
  await click("Demo shop");
  await page.getByText("Hello, Ajay!").waitFor();
  await page.locator("header .avatar").click();
  await click("Reset demo");
  await click("Reset demo");
  await page.waitForLoadState("networkidle");
  await page.locator("header .avatar").click();
  await click("Sign out");
  for (const [k, v] of Object.entries(credentials))
    await page.locator("input[name=" + k + "]").fill(v);
  await click("Sign in");
  await page.getByText("Hello, Test Owner!").waitFor();
  assert.match(await page.locator(".listRow").first().innerText(), /200/);
  await click("New sale");
  await dialog.locator("input[list=products]").fill("Sugar");
  await dialog.locator("select[aria-label=Language]").selectOption("mr");
  assert.equal(
    await dialog.locator("input[list=products]").inputValue(),
    "Sugar",
  );
  assert.deepEqual(errors, []);
  console.log(
    "Registration, correction, demo reset, sign-in, isolation and language switching passed",
  );
} finally {
  await browser.close();
}
