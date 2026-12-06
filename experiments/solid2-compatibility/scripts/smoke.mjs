import assert from "node:assert/strict";
const origin = process.env.FIXTURE_ORIGIN ?? "http://127.0.0.1:3177";
const request = (path, init) => fetch(origin + path, init);
for (let attempt = 0; attempt < 60; attempt++) {
  try { if ((await request("/")).ok) break; } catch { /* starting */ }
  if (attempt === 59) throw new Error("Fixture server not ready");
  await new Promise(resolve => setTimeout(resolve, 500));
}
const home = await request("/");
assert.equal(home.status, 200);
assert.match(await home.text(), /Fixture home/);
const results = await Promise.all(Array.from({ length: 8 }, (_, i) => i % 2 ? "alice" : "bob").map(async identity => {
  const response = await request("/plants/fern", { headers: { cookie: "fixture-user=" + identity } });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control") ?? "", /private, no-store/);
  assert.match(response.headers.get("vary") ?? "", /Cookie/i);
  const cookies = response.headers.getSetCookie();
  assert.ok(cookies.some(c => c.startsWith("fixture-access=one;")), "access cookie missing");
  assert.ok(cookies.some(c => c.startsWith("fixture-refresh=two;") && c.includes("Expires=Wed, 01 Jan 2031")), "refresh cookie missing or split");
  const html = await response.text();
  assert.match(html, /Plant (?:<!--.*?-->)?fern/);
  assert.match(html, new RegExp("Identity (?:<!--.*?-->)?" + identity));
  assert.ok(!html.includes("Identity " + (identity === "alice" ? "bob" : "alice")));
  return { identity, cookies: cookies.length };
}));
const redirect = await request("/fixture-redirect", { redirect: "manual" });
assert.equal(redirect.status, 302);
assert.equal(redirect.headers.get("location"), "/plants/fern");
assert.equal((await request("/fixture-error")).status, 422);
assert.match(await (await request("/does-not-exist")).text(), /Fixture not found/);
console.log(JSON.stringify({ status: "passed", concurrentRequests: results, redirect: true, errorStatus: true, fallback: true }, null, 2));
