import assert from "node:assert/strict";
import { chromium } from "playwright";
const origin = process.env.FIXTURE_ORIGIN ?? "http://127.0.0.1:3177";
const channel = process.env.FIXTURE_CHROME_CHANNEL;
const browser = await chromium.launch({ headless: true, ...(channel ? { channel } : {}) });
console.error("browser version:", browser.version());
const results = [];
async function probe(name, run) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.setDefaultTimeout(15000);
  page.on("pageerror", error => { errors.push(error.message); console.error(name, "pageerror:", error.message); });
  page.on("requestfailed", request => console.error(name, "requestfailed:", request.method(), request.url(), request.failure()?.errorText));
  page.on("response", response => {
    const path = new URL(response.url()).pathname;
    if (path.startsWith("/_server")) {
      console.error(name, "RPC", response.request().method(), response.status(), path,
        JSON.stringify({ location: response.headers()["location"], revalidate: response.headers()["x-revalidate"], flight: response.headers()["x-single-flight"] }));
    } else if (response.status() >= 400) {
      console.error(name, "HTTP", response.status(), path);
    }
  });
  try {
    console.error("stage:", name);
    await run(page, context);
    assert.deepEqual(errors, []);
    results.push({ name, passed: true });
  } catch (error) {
    console.error(name, "failed at", page.url(), error);
    console.error(name, "DOM:", (await page.locator("body").innerText().catch(() => "")).slice(0, 1000));
    results.push({ name, passed: false, message: error instanceof Error ? error.message : String(error) });
  } finally {
    await context.close();
  }
}
try {
  await probe("hydration", async page => {
    await page.goto(origin);
    await page.locator("#counter").click();
    await page.locator("#counter").filter({ hasText: "Count 1" }).waitFor();
  });
  await probe("upload", async page => {
    await page.goto(origin);
    await page.locator("#document").setInputFiles({ name: "fixture.txt", mimeType: "text/plain", buffer: Buffer.from("fixture") });
    await page.locator("#upload-result").filter({ hasText: "fixture.txt:7:fixture" }).waitFor();
  });
  await probe("server redirect via named form action", async page => {
    await page.goto(origin);
    await Promise.all([
      page.waitForURL("**/plants/fern"),
      page.locator("#redirect").click(),
    ]);
    await page.locator("#plant").filter({ hasText: "Plant fern" }).waitFor();
  });
  await probe("mutation revalidation and cookies", async (page, context) => {
    await page.goto(origin + "/plants/fern");
    await page.locator("#note").filter({ hasText: "Note original" }).waitFor();
    await page.locator("#save").click();
    await page.locator("#note").filter({ hasText: "Note updated" }).waitFor();
    await page.waitForFunction(() => document.title === "Plant fern");
    const cookies = await context.cookies();
    assert.ok(cookies.some(c => c.name === "fixture-note" && c.value === "updated"));
  });
  const failures = results.filter(result => !result.passed).length;
  console.log(JSON.stringify({ status: failures ? "failed" : "passed", failures, results }, null, 2));
  if (failures) process.exitCode = 1;
} finally { await browser.close(); }
