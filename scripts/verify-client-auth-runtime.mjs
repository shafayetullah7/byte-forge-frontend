// Built-server HTTP smoke with a loopback API fixture. No provider login.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";

let sessionChecks = 0;
let privateCalls = 0;
const fixture = createServer((request, response) => {
  const path = new URL(request.url, "http://localhost").pathname;
  if (path === "/api/v1/user/auth/oidc-check") sessionChecks++;
  if (path === "/api/v1/user/buyer/addresses" || path.startsWith("/api/v1/user/buyer/checkout/")) privateCalls++;
  response.writeHead(401, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  response.end(JSON.stringify({ success: false, message: "Authentication required" }));
});
fixture.listen(3005, "127.0.0.1");
await once(fixture, "listening");
const app = spawn(process.execPath, [".output/server/index.mjs"], {
  env: { ...process.env, HOST: "127.0.0.1", PORT: "3000", NODE_ENV: "production" },
  stdio: "inherit",
});
const origin = "http://127.0.0.1:3000";
try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (app.exitCode !== null) throw new Error("Built storefront exited");
    try {
      const health = await fetch(origin + "/health", { signal: AbortSignal.timeout(1000) });
      if (health.ok) { ready = true; break; }
    } catch {}
    await delay(500);
  }
  assert.ok(ready, "Built storefront must start");
  for (const path of ["/app/addresses", "/checkout", "/checkout/confirmation"]) {
    const response = await fetch(origin + path, {
      redirect: "manual", signal: AbortSignal.timeout(15000), headers: { Accept: "text/html" },
    });
    assert.ok([302, 303, 307, 308].includes(response.status), path + " expected redirect, got " + response.status);
    const location = new URL(response.headers.get("location"), origin);
    assert.equal(location.pathname, "/api/v1/user/auth/oidc/login");
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    await response.text();
  }
  assert.ok(sessionChecks >= 3);
  assert.equal(privateCalls, 0, "Private content must not fetch before session admission");
  console.log("Storefront protected address and checkout documents reject anonymous requests before data loading");
} finally {
  app.kill("SIGTERM");
  fixture.closeAllConnections();
  await new Promise(resolve => fixture.close(resolve));
}
