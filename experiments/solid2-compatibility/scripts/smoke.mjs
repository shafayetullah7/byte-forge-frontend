import assert from "node:assert/strict";
const origin = process.env.FIXTURE_ORIGIN ?? "http://127.0.0.1:3177";
const request = (path, init) => fetch(origin + path, { signal: AbortSignal.timeout(10000), ...init });
const report = [];
let failures = 0;

function check(name, assertion) {
  try {
    assertion();
    report.push({ name, passed: true });
  } catch (error) {
    failures++;
    report.push({ name, passed: false, message: error instanceof Error ? error.message : String(error) });
  }
}

async function inspect(path, init) {
  const response = await request(path, init);
  const html = await response.text();
  const cookies = response.headers.getSetCookie();
  // This fixture exclusively processes synthetic identities and cookies.
  const normalized = html.replace(/<!--[\s\S]*?-->/g, "");
  return { response, html, normalized, cookies };
}

function textAt(html, tag, id) {
  const pattern = new RegExp("<" + tag + "\\b[^>]*\\bid=[\\\"']" + id + "[\\\"'][^>]*>([\\s\\S]*?)</" + tag + ">", "i");
  return pattern.exec(html)?.[1]?.trim() ?? "";
}

for (let attempt = 0; attempt < 60; attempt++) {
  try { if ((await request("/")).ok) break; } catch { /* starting */ }
  if (attempt === 59) throw new Error("Fixture server not ready");
  await new Promise(resolve => setTimeout(resolve, 500));
}

async function probe(name, run) {
  try { await run(); }
  catch (error) {
    failures++;
    report.push({ name, passed: false, message: error instanceof Error ? error.message : String(error) });
  }
}
await probe("home", async () => {
  const { response, normalized } = await inspect("/");
  check("home status", () => assert.equal(response.status, 200));
  check("home SSR content", () => assert.match(normalized, /<h1[^>]*>Fixture home<\/h1>/i));
});

await Promise.all(Array.from({ length: 8 }, (_, i) => {
  const identity = i % 2 ? "alice" : "bob";
  const label = "request " + i + " (" + identity + ")";
  return probe(label, async () => {
    const { response, normalized, cookies } = await inspect("/plants/fern", { headers: { cookie: "fixture-user=" + identity } });
    const plant = textAt(normalized, "h1", "plant");
    const user = textAt(normalized, "p", "identity");
    const title = [...normalized.matchAll(/<title[^>]*>([\s\S]*?)<\/title>/gi)].map(match => match[1]);
    const detail = { label, status: response.status, cacheControl: response.headers.get("cache-control"), vary: response.headers.get("vary"), cookies, plant, user, title };
    if (!plant || !user || response.status !== 200) detail.bodyExcerpt = normalized.slice(0, 2000);
    console.error(JSON.stringify(detail));
    check(label + " status", () => assert.equal(response.status, 200));
    check(label + " private cache", () => assert.match(detail.cacheControl ?? "", /private, no-store/));
    check(label + " vary cookie", () => assert.match(detail.vary ?? "", /Cookie/i));
    check(label + " access cookie", () => assert.ok(cookies.some(c => c.startsWith("fixture-access=one;")), "access cookie missing"));
    check(label + " refresh cookie", () => assert.ok(cookies.some(c => c.startsWith("fixture-refresh=two;") && c.includes("Expires=Wed, 01 Jan 2031")), "refresh cookie missing or split"));
    check(label + " server-rendered plant", () => assert.equal(plant, "Plant fern"));
    check(label + " request identity", () => assert.equal(user, "Identity " + identity));
    check(label + " no other identity", () => assert.ok(!normalized.includes("Identity " + (identity === "alice" ? "bob" : "alice"))));
    check(label + " SSR title", () => assert.ok(title.includes("Plant fern"), "dynamic title missing"));
    check(label + " SSR description", () => assert.ok((normalized.match(/<meta\b[^>]*>/gi) ?? []).some(tag => /\bname=["']description["']/i.test(tag) && /\bcontent=["']Fixture fern["']/i.test(tag)), "dynamic description missing"));
  });
}));

// Independently exercise the same query without metadata or form serialization.
await probe("read-only diagnostic route", async () => {
  const { response, normalized, cookies } = await inspect("/fixture-read/fern", { headers: { cookie: "fixture-user=alice" } });
  const text = textAt(normalized, "p", "read-only-result");
  console.error(JSON.stringify({ probe: "read-only", status: response.status, text, cookies, bodyExcerpt: response.status !== 200 ? normalized.slice(0, 2000) : undefined }));
  check("read-only query status", () => assert.equal(response.status, 200));
  check("read-only query SSR identity", () => assert.equal(text, "fern:alice"));
  check("read-only cookie propagation", () => assert.ok(cookies.some(cookie => cookie.startsWith("fixture-refresh=two;"))));
});

await probe("middleware redirect", async () => {
  const response = await request("/fixture-redirect", { redirect: "manual" });
  check("redirect status", () => assert.equal(response.status, 302));
  check("redirect location", () => assert.equal(response.headers.get("location"), "/plants/fern"));
});
await probe("middleware error", async () => {
  const response = await request("/fixture-error");
  check("error status", () => assert.equal(response.status, 422));
});
await probe("fallback route", async () => {
  const { normalized } = await inspect("/does-not-exist");
  check("fallback content", () => assert.match(normalized, /<h1[^>]*>Fixture not found<\/h1>/i));
});
console.log(JSON.stringify({ status: failures ? "failed" : "passed", checks: report.length, failures, report }, null, 2));
if (failures) process.exitCode = 1;
