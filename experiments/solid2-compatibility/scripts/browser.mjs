import assert from "node:assert/strict";
import { chromium } from "playwright";
const origin = process.env.FIXTURE_ORIGIN ?? "http://127.0.0.1:3177";
const channel = process.env.FIXTURE_CHROME_CHANNEL;
const browser = await chromium.launch({ headless: true, ...(channel ? { channel } : {}) });
console.error("browser version:", browser.version());
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.setDefaultTimeout(15000);
  page.on("pageerror", error => { errors.push(error.message); console.error("pageerror:", error.message); });
  page.on("requestfailed", request => console.error("requestfailed:", request.method(), request.url(), request.failure()?.errorText));
  page.on("response", response => { if (response.status() >= 400) console.error("HTTP", response.status(), response.url()); });
  console.error("stage: hydration");
  await page.goto(origin);
  await page.locator("#counter").click();
  await page.locator("#counter").filter({ hasText: "Count 1" }).waitFor();
  console.error("stage: upload");
  await page.locator("#document").setInputFiles({ name: "fixture.txt", mimeType: "text/plain", buffer: Buffer.from("fixture") });
  await page.locator("#upload-result").filter({ hasText: "fixture.txt:7:fixture" }).waitFor();
  console.error("stage: redirect");
  await Promise.all([
    page.waitForURL("**/plants/fern"),
    page.locator("#redirect").click(),
  ]);
  await page.locator("#plant").filter({ hasText: "Plant fern" }).waitFor();
  await page.locator("#note").filter({ hasText: "Note original" }).waitFor();
  console.error("stage: mutation and revalidation");
  await page.locator("#save").click();
  await page.locator("#note").filter({ hasText: "Note updated" }).waitFor();
  await page.waitForFunction(() => document.title === "Plant fern");
  const cookies = await context.cookies();
  assert.ok(cookies.some(c => c.name === "fixture-note" && c.value === "updated"));
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ status: "passed", hydration: true, upload: true, serverRedirect: true, actionRevalidation: true, cookies: true }));
} finally { await browser.close(); }
