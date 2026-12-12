import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn, spawnSync } from "node:child_process";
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
    authorization: req.headers.authorization, locale: req.headers["x-locale"], cookie: req.headers.cookie });
  const send = (body, status = 200) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  };
  if (url.pathname === "/api/v1/user/auth/oidc/login") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    return res.end("<h1>Fixture OIDC login</h1>");
  }
  if (url.pathname === "/api/v1/user/auth/oidc/logout") {
    let body = "";
    req.on("data", chunk => { body += chunk; });
    req.on("end", () => {
      const form = new URLSearchParams(body);
      requests.push({ path: url.pathname, method: req.method, xsrf: form.get("xsrf"), allDevices: form.get("allDevices") });
      if (req.method !== "POST" || form.get("xsrf") !== "candidate-xsrf") return send({ message: "Invalid fixture logout" }, 403);
      res.writeHead(303, { Location: "http://127.0.0.1:" + appPort + "/about",
        "Set-Cookie": ["bfAccessToken=; Path=/; Max-Age=0; HttpOnly", "bf-xsrf-token=; Path=/; Max-Age=0"] });
      res.end();
    });
    return;
  }
  if (url.pathname === "/api/v1/user/auth/oidc-check") {
    if ((req.headers.cookie ?? "").includes("bfAccessToken=fixture-unavailable")) return send({ message: "CANDIDATE_INTERNAL_ERROR_MARKER" }, 503);
    if (!identity) return send({ message: "Unauthenticated fixture request" }, 401);
    res.setHeader("Set-Cookie", [
      "bfAccessToken=" + identity + "; Path=/; HttpOnly",
      "bfRefreshToken=" + identity + "; Path=/; HttpOnly; Expires=Wed, 01 Jan 2031 00:00:00 GMT",
      "adminAccessToken=unexpected; Path=/; HttpOnly",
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
  if (["/api/v1/plants/candidate-missing", "/api/v1/shops/candidate-missing"].includes(url.pathname)) {
    return send({ message: "Resource not found" }, 404);
  }
  if (["/api/v1/plants/candidate-unavailable", "/api/v1/shops/candidate-unavailable"].includes(url.pathname)) {
    return send({ message: "CANDIDATE_INTERNAL_ERROR_MARKER", details: "CANDIDATE_PRIVATE_STACK_MARKER" }, 503);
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
const image = process.env.CANDIDATE_DOCKER_IMAGE;
const containerName = "byteforge-candidate-" + process.pid;
let log = "";
try {
  mock.listen(apiPort, "127.0.0.1");
  await once(mock, "listening");
  const runtime = image ? "docker" : process.execPath;
  const args = image
    ? ["run", "--rm", "--name", containerName, "--network", "host", "-e", "PORT=" + appPort, image]
    : ["dist/server/node.js"];
  child = spawn(runtime, args, {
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
  if (image) {
    await check("container health endpoint", async () => {
      const response = await request("/health");
      assert.equal(response.status, 200);
      assert.match(await response.text(), /status.{0,40}ok/);
    });
  }
  await check("cross-origin and unverified RPC requests rejected before dispatch", async () => {
    for (const headers of [
      { origin: "https://other.example.invalid", "sec-fetch-site": "cross-site" },
      { origin: "null" },
      {},
    ]) {
      const response = await request("/_server/candidate-invalid-id", { method: "POST", headers, body: "{}" });
      assert.equal(response.status, 403);
      assert.match(response.headers.get("cache-control") ?? "", /no-store/);
      assert.equal(await response.text(), "Invalid request origin.");
    }
  });
  await check("storefront document security headers", async () => {
    for (const path of ["/about", "/app/settings", "/candidate-nonexistent-page/deep"]) {
      const response = await request(path);
      assert.equal(response.headers.get("x-content-type-options"), "nosniff");
      assert.equal(response.headers.get("x-frame-options"), "DENY");
      assert.equal(response.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
      assert.match(response.headers.get("permissions-policy") ?? "", /camera=\(\)/);
      assert.match(response.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
      await response.arrayBuffer();
    }
  });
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
      const response = await request("/about", { headers: { cookie: "bfAccessToken=" + identity + "; locale=" + locale + "; adminAccessToken=fixture-admin; userAccessToken=fixture-sso" } });
      assert.equal(response.status, 200);
      const html = await response.text();
      assert.match(html, /About ByteForge/);
      const cookies = response.headers.getSetCookie();
      assert.ok(cookies.some(c => c.startsWith("bfAccessToken=" + identity + ";")), "Missing access cookie");
      assert.ok(cookies.some(c => c.startsWith("bfRefreshToken=" + identity + ";") && c.includes("Expires=Wed, 01 Jan 2031")), "Missing or split refresh cookie");
      assert.ok(!cookies.some(c => c.includes(other)), "Cross-request cookie leakage");
      assert.ok(!cookies.some(c => c.startsWith("adminAccessToken=")), "Unexpected upstream cookie propagated");
      assert.ok(!html.includes(other), "Cross-request identity leakage");
    });
  }));
  for (const [identity, locale] of [["fixture-alice", "en"], ["fixture-bob", "bn"]]) {
    await check("request-local API headers " + identity, async () => {
      const matching = requests.filter(r => r.path === "/api/v1/user/auth/oidc-check" && r.identity === identity);
      assert.ok(matching.length >= 3, "Expected separate upstream session checks");
      assert.ok(matching.every(r => r.authorization === undefined && r.locale === locale), "Ambient cookie converted to bearer or incorrect locale");
      assert.ok(matching.every(r => !r.cookie.includes("adminAccessToken=") && !r.cookie.includes("userAccessToken=")), "Unrelated cookies forwarded");
    });
  }
  const loginEndpoint = "http://127.0.0.1:" + apiPort + "/api/v1/user/auth/oidc/login";
  const assertLoginRedirect = async (path, expectedReturn) => {
    const response = await request(path);
    const body = await response.text();
    assert.ok([301, 302, 303, 307, 308].includes(response.status), "Expected HTTP redirect, got " + response.status + "; body: " + body.slice(0, 300));
    const target = new URL(response.headers.get("location"), origin);
    assert.equal(target.origin + target.pathname, loginEndpoint);
    assert.equal(target.searchParams.get("returnTo"), expectedReturn);
  };
  await check("guest protected route redirects before rendering", async () => {
    await assertLoginRedirect("/app/settings?tab=privacy", "/app/settings?tab=privacy");
  });
  await check("guest seller route redirects before rendering", async () => {
    await assertLoginRedirect("/app/seller/setup-shop", "/app/seller/setup-shop");
  });
  await check("legacy login preserves safe return path", async () => {
    await assertLoginRedirect("/login?returnTo=" + encodeURIComponent("/app/settings?tab=privacy"), "/app/settings?tab=privacy");
  });
  for (const unsafe of ["https://outside.example.invalid", "//outside.example.invalid", "/login", "/\\outside.example.invalid"]) {
    await check("unsafe return path rejected: " + unsafe, async () => {
      await assertLoginRedirect("/login?returnTo=" + encodeURIComponent(unsafe), "/");
    });
  }
  await check("OIDC error page does not redirect", async () => {
    const response = await request("/login?oidc_error=access_denied");
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /Could not sign you in/);
    assert.match(html, /You cancelled sign in/);
  });
  await check("authenticated protected route renders private page", async () => {
    const response = await request("/app/settings", { headers: { cookie: "bfAccessToken=fixture-alice; locale=en" } });
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /<h2[^>]*>\s*Settings\s*<\/h2>/i);
    assert.match(html, /fixture-alice/);
    assert.ok(!html.includes("fixture-bob"));
    assert.match(html, /noindex, nofollow/);
  });
  await check("legacy dashboard redirects to app", async () => {
    const response = await request("/dashboard");
    assert.ok([301, 302, 303, 307, 308].includes(response.status), "Expected dashboard redirect, got " + response.status);
    assert.equal(new URL(response.headers.get("location"), origin).pathname, "/app");
    await response.arrayBuffer();
  });
  for (const [path, title] of [
    ["/candidate-nonexistent-page/deep", "Page not found"],
    ["/plants/candidate-missing", "Plant not found"],
    ["/shops/candidate-missing", "Shop not found"],
  ]) {
    await check("404 document and noindex: " + path, async () => {
      const response = await request(path);
      const html = await response.text();
      assert.equal(response.status, 404, "Incorrect status for " + path);
      assert.ok(html.includes(title), "Missing not-found message");
      assert.match(html, /noindex, nofollow/);
    });
  }
  for (const path of ["/plants/candidate-unavailable", "/shops/candidate-unavailable"]) {
    await check("upstream failure status and safe error: " + path, async () => {
      const response = await request(path);
      const html = await response.text();
      assert.ok(response.status >= 500 && response.status < 600, "Expected 5xx, got " + response.status);
      assert.ok(!html.includes("CANDIDATE_INTERNAL_ERROR_MARKER"), "Internal API error exposed");
      assert.ok(!html.includes("CANDIDATE_PRIVATE_STACK_MARKER"), "Internal API details exposed");
      assert.ok(!html.includes("Resource not found"), "Outage presented as 404");
    });
  }
  // Listing filters live in the URL; the server render must query with them
  // (state seeded only by client effects rendered page 1, unfiltered, on SSR).
  for (const [path, api] of [["/plants?search=candidatefern&page=2", "/api/v1/plants"], ["/shops?search=candidatenursery&page=2", "/api/v1/shops"]]) {
    await check("SSR listing honours URL filters: " + path, async () => {
      const before = requests.length;
      const response = await request(path);
      await response.arrayBuffer();
      const term = new URL(path, origin).searchParams.get("search");
      const hit = requests.slice(before).find(r => r.path === api && new URLSearchParams(r.query).get("search") === term);
      assert.ok(hit, "Server did not query " + api + " with search=" + term);
      assert.equal(new URLSearchParams(hit.query).get("page"), "2", "Server ignored page=2");
    });
  }
  // A preload that returns a composed promise (Promise.all, async) leaves its
  // rejection unhandled, which exits Node: one guest request took the site down.
  await check("rejecting route preloads do not exit the server", async () => {
    const guest = ["candidate-missing", "candidate-unavailable"].flatMap(slug =>
      ["/campaigns/", "/campaigns/candidate-missing", "/articles/", "/articles/candidate-missing", "/products", "/reviews"]
        .map(sub => "/shops/" + slug + sub));
    const seller = ["/app/seller/", "/app/seller/campaigns/", "/app/seller/articles/", "/app/seller/subscription/", "/app/seller/my-shop/storefront"];
    for (const path of guest) await (await request(path)).arrayBuffer();
    for (const path of seller) await (await request(path, { headers: { cookie: "bfAccessToken=fixture-alice" } })).arrayBuffer();
    await delay(500);
    if (child) assert.equal(child.exitCode, null, "Production server exited after a rejected preload");
    const health = await request("/health");
    assert.equal(health.status, 200, "Server unavailable after rejected preloads");
    await health.arrayBuffer();
  });
  await check("session verification outage does not redirect to login", async () => {
    const response = await request("/app/settings", { headers: { cookie: "bfAccessToken=fixture-unavailable" } });
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("location"), null);
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    const body = await response.text();
    assert.ok(!body.includes("CANDIDATE_INTERNAL_ERROR_MARKER"));
    assert.ok(!body.includes("Settings"));
  });
  if (process.env.CANDIDATE_BROWSER_MODULE) {
    const { verifyBrowser } = await import("./verify-candidate-browser.mjs");
    await verifyBrowser({ origin, check, requests, loginEndpoint });
  }
} finally {
  if (image) spawnSync("docker", ["rm", "-f", containerName], { stdio: "ignore", timeout: 10000 });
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
