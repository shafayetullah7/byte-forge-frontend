import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";

// Matches the isolated VITE_API_BASE_URL used by the candidate build.
const apiPort = 3005;
const appPort = 3178;
const origin = "http://127.0.0.1:" + appPort;
const site = "https://candidate.example.invalid";
const requests = [];
const report = [];
const mock = createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1:" + apiPort);
  const identity = /(?:^|;\s*)bfAccessToken=(fixture-alice|fixture-bob)(?:;|$)/.exec(req.headers.cookie ?? "")?.[1];
  requests.push({ path: url.pathname, query: url.searchParams.toString(), identity,
    authorization: req.headers.authorization, locale: req.headers["x-locale"] });
  const send = (body, status = 200) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  };
  if (url.pathname === "/api/v1/user/auth/oidc-check") {
    if (!identity) return send({ message: "Unauthenticated fixture request" }, 401);
    res.setHeader("Set-Cookie", [
      "candidate-access=" + identity + "; Path=/; HttpOnly",
      "candidate-refresh=" + identity + "; Path=/; HttpOnly; Expires=Wed, 01 Jan 2031 00:00:00 GMT",
    ]);
    return send({ success: true, data: {
      id: identity, firstName: identity === "fixture-alice" ? "Alice" : "Bob",
      lastName: "Fixture", userName: identity, email: identity + "@example.invalid",
      emailVerified: true, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z",
    } });
  }
  if (url.pathname === "/api/v1/user/buyer/cart/count") {
    return send({ success: true, data: { itemsCount: 1, totalQuantity: identity === "fixture-alice" ? 7 : 3 } });
  }
  if (url.pathname === "/api/v1/plants" || url.pathname === "/api/v1/shops") {
    return send({ success: true, data: [{ slug: url.pathname.endsWith("plants") ? "candidate-fern" : "candidate-nursery" }],
      meta: { page: 1, limit: 100, total: 1, pages: 1 } });
  }
  return send({ message: "Unexpected fixture endpoint" }, 404);
});

const request = (path, init = {}) => fetch(origin + path, { signal: AbortSignal.timeout(12000), redirect: "manual", ...init });
let failures = 0;
async function check(name, run) {
  try { await run(); report.push({ name, passed: true }); }
  catch (error) { failures++; report.push({ name, passed: false, message: error instanceof Error ? error.message : String(error) }); }
}
let child;
let log = "";
try {
  mock.listen(apiPort, "127.0.0.1");
  await once(mock, "listening");
  child = spawn(process.execPath, ["dist/server/node.js"], {
    env: { ...process.env, NODE_ENV: "production", HOST: "127.0.0.1", PORT: String(appPort) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  child.stdout.on("data", chunk => { log = (log + chunk).slice(-16000); });
  child.stderr.on("data", chunk => { log = (log + chunk).slice(-16000); });
  for (let attempt = 0; ; attempt++) {
    if (child.exitCode !== null) throw new Error("Production server exited: " + child.exitCode);
    try { const ready = await request("/robots.txt"); await ready.arrayBuffer(); break; }
    catch { if (attempt >= 39) throw new Error("Production server not reachable"); await delay(250); }
  }
  await check("robots middleware GET", async () => {
    const response = await request("/robots.txt");
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") ?? "", /^text\/plain/);
    assert.match(response.headers.get("cache-control") ?? "", /max-age=86400/);
    assert.match(await response.text(), /Sitemap: https:\/\/candidate\.example\.invalid\/sitemap\.xml/);
  });
  await check("robots middleware HEAD", async () => {
    const response = await request("/robots.txt", { method: "HEAD" });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") ?? "", /^text\/plain/);
    assert.equal(await response.text(), "");
  });
  await check("sitemap server queries and response", async () => {
    const response = await request("/sitemap.xml");
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") ?? "", /^application\/xml/);
    const xml = await response.text();
    assert.ok(xml.includes(site + "/plants/candidate-fern"), "Dynamic plant URL missing");
    assert.ok(xml.includes(site + "/shops/candidate-nursery"), "Dynamic shop URL missing");
    for (const path of ["/api/v1/plants", "/api/v1/shops"]) {
      assert.ok(requests.some(r => r.path === path && new URLSearchParams(r.query).get("limit") === "100"), "Missing paginated API call " + path);
    }
  });
  await Promise.all(Array.from({ length: 6 }, (_, i) => {
    const identity = i % 2 ? "fixture-bob" : "fixture-alice";
    const other = i % 2 ? "fixture-alice" : "fixture-bob";
    const locale = i % 2 ? "bn" : "en";
    return check("SSR request " + i + " (" + identity + ")", async () => {
      const response = await request("/about", { headers: { cookie: "bfAccessToken=" + identity + "; locale=" + locale } });
      assert.equal(response.status, 200);
      const html = await response.text();
      assert.match(html, /About ByteForge/);
      const cookies = response.headers.getSetCookie();
      assert.ok(cookies.some(c => c.startsWith("candidate-access=" + identity + ";")), "Missing access cookie");
      assert.ok(cookies.some(c => c.startsWith("candidate-refresh=" + identity + ";") && c.includes("Expires=Wed, 01 Jan 2031")), "Missing or split refresh cookie");
      assert.ok(!cookies.some(c => c.includes(other)), "Cross-request cookie leakage");
      assert.ok(!html.includes(other), "Cross-request identity leakage");
    });
  }));
  for (const [identity, locale] of [["fixture-alice", "en"], ["fixture-bob", "bn"]]) {
    await check("request-local API headers " + identity, async () => {
      const matching = requests.filter(r => r.path === "/api/v1/user/auth/oidc-check" && r.identity === identity);
      assert.ok(matching.length >= 3, "Expected separate upstream session checks");
      assert.ok(matching.every(r => r.authorization === "Bearer " + identity && r.locale === locale), "Incorrect forwarded identity or locale");
    });
  }
  if (process.env.CANDIDATE_BROWSER_MODULE) {
    const { verifyBrowser } = await import("./verify-candidate-browser.mjs");
    await verifyBrowser({ origin, check });
  }
} finally {
  if (child && child.exitCode === null) {
    child.kill("SIGTERM");
    await Promise.race([once(child, "exit"), delay(2000)]);
    if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
  }
  mock.closeAllConnections();
  await new Promise(resolve => mock.close(resolve));
  console.log(JSON.stringify({ checks: report.length, failures, report }, null, 2));
  if (failures || report.length === 0) console.error("Production server log:\n" + log);
}
if (failures) process.exitCode = 1;
