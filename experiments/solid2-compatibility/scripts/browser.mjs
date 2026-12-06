import assert from "node:assert/strict";
import { chromium } from "playwright";
const origin = process.env.FIXTURE_ORIGIN ?? "http://127.0.0.1:3177";
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(origin);
  await page.locator("#counter").click();
  await page.locator("#counter").getByText("Count 1").waitFor();
  await page.locator("#document").setInputFiles({ name: "fixture.txt", mimeType: "text/plain", buffer: Buffer.from("fixture") });
  await page.locator("#upload-result").getByText("fixture.txt:7:fixture").waitFor();
  await page.locator("#redirect").click();
  await page.waitForURL("**/plants/fern");
  await page.locator("#plant").getByText("Plant fern").waitFor();
  await page.locator("#note").getByText("Note original").waitFor();
  await page.locator("#save").click();
  await page.locator("#note").getByText("Note updated").waitFor();
  const cookies = await context.cookies();
  assert.ok(cookies.some(c => c.name === "fixture-note" && c.value === "updated"));
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ status: "passed", hydration: true, upload: true, serverRedirect: true, actionRevalidation: true, cookies: true }));
} finally { await browser.close(); }
