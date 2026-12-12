import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

export async function verifyBrowser({ origin, check, requests, loginEndpoint }) {
  const { chromium } = await import(pathToFileURL(process.env.CANDIDATE_BROWSER_MODULE).href);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  console.log("Browser version:", browser.version());
  const helpTitle = "Help Center";
  const banglaTitle = "সহায়তা কেন্দ্র";
  const codTitle = "ক্যাশ অন ডেলিভারি (COD)";
  try {
    await check("SSR content and metadata without JavaScript", async () => {
      const context = await browser.newContext({ javaScriptEnabled: false, colorScheme: "light" });
      try {
        const page = await context.newPage();
        const response = await page.goto(origin + "/help");
        assert.equal(response.status(), 200);
        // Preserve evidence of the actual no-script DOM, not just a locator timeout.
        const heading = page.locator("h1");
        if (await heading.count() !== 1) {
          console.error("No-script SSR diagnostics:", JSON.stringify({
            title: await page.title(),
            body: (await page.locator("body").innerText()).slice(0, 1000),
            rawHeadingPresent: /<h1\b[^>]*>\s*Help Center\s*<\/h1>/i.test(await response.text()),
            templates: await page.locator("template").count(),
          }));
        }
        assert.equal(await heading.innerText({ timeout: 5000 }), helpTitle);
        assert.equal(await page.title(), helpTitle + " — Byte Forge");
        assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), "https://candidate.example.invalid/help");
      } finally { await context.close(); }
    });

    for (const [theme, colorScheme, expected] of [
      ["dark", "light", "rgb(251, 249, 241)"],
      ["light", "dark", "rgb(21, 58, 36)"],
    ]) {
      await check("explicit " + theme + " CSS overrides " + colorScheme + " system theme", async () => {
        const themed = await browser.newContext({ colorScheme, viewport: { width: 1440, height: 900 } });
        try {
          await themed.addCookies([{ name: "theme", value: theme, url: origin }]);
          const page = await themed.newPage();
          await page.goto(origin + "/help");
          const heading = page.getByRole("heading", { name: helpTitle, exact: true });
          await heading.waitFor();
          assert.equal(await page.locator("html").evaluate(el => el.classList.contains("dark")), theme === "dark");
          assert.equal(await heading.evaluate(el => getComputedStyle(el).color), expected);
          assert.equal(await heading.evaluate(el => getComputedStyle(el).fontSize), "30px");
          assert.match(await heading.evaluate(el => getComputedStyle(el).fontFamily), /Plus Jakarta Sans Variable/);
        } finally { await themed.close(); }
      });
    }

    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "light" });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const errors = [];
    const assetFailures = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => {
      if (["error", "warning"].includes(message.type()) && /hydrat|mismatch/i.test(message.text())) errors.push(message.text());
    });
    page.on("response", response => {
      if (response.url().startsWith(origin + "/") && ["script", "stylesheet"].includes(response.request().resourceType()) && response.status() >= 400) {
        assetFailures.push(response.status() + " " + new URL(response.url()).pathname);
      }
    });
    page.on("requestfailed", request => {
      if (request.url().startsWith(origin + "/") && ["script", "stylesheet"].includes(request.resourceType())) assetFailures.push(request.failure()?.errorText);
    });
    try {
      await check("hydrated theme control and cookie persistence", async () => {
        await page.goto(origin + "/help");
        await page.getByRole("heading", { name: helpTitle, exact: true }).waitFor();
        const toggle = page.getByRole("button", { name: "Toggle theme", exact: true }).and(page.locator(":visible"));
        await toggle.click();
        await page.waitForFunction(() => document.documentElement.classList.contains("dark") && document.cookie.includes("theme=dark"));
        await toggle.click();
        await page.waitForFunction(() => !document.documentElement.classList.contains("dark") && document.cookie.includes("theme=light"));
        await toggle.click();
        await page.waitForFunction(() => document.documentElement.classList.contains("dark"));
      });
      await check("hydrated locale switch and reactive page metadata", async () => {
        const bn = page.getByRole("button", { name: "BN", exact: true }).and(page.locator(":visible"));
        await bn.click();
        await page.getByRole("heading", { name: banglaTitle, exact: true }).waitFor();
        await page.waitForFunction(title => document.title === title + " — Byte Forge" && document.cookie.includes("locale=bn"), banglaTitle);
        assert.equal(await bn.getAttribute("aria-pressed"), "true");
      });
      await check("client navigation without document reload", async () => {
        await page.evaluate(() => { window.__candidateNavigationMarker = "same-document"; });
        await Promise.all([
          page.waitForURL("**/help/cod"),
          page.locator('a[href="/help/cod"]').and(page.locator(":visible")).first().click(),
        ]);
        await page.getByRole("heading", { name: codTitle, exact: true }).waitFor();
        assert.equal(await page.evaluate(() => window.__candidateNavigationMarker), "same-document");
        await page.waitForFunction(title => document.title === title + " — Byte Forge", codTitle);
        await page.goBack();
        await page.getByRole("heading", { name: banglaTitle, exact: true }).waitFor();
        assert.equal(await page.evaluate(() => window.__candidateNavigationMarker), "same-document");
      });
      await check("locale and theme survive a full reload", async () => {
        await page.reload();
        await page.getByRole("heading", { name: banglaTitle, exact: true }).waitFor();
        assert.equal(await page.locator("html").getAttribute("lang"), "bn");
        assert.ok(await page.evaluate(() => document.documentElement.classList.contains("dark")));
      });
      await check("no browser exceptions, hydration mismatch or failed assets", async () => {
        assert.deepEqual(errors, []);
        assert.deepEqual(assetFailures, []);
      });
    } finally { await context.close(); }

    await check("guest client navigation redirects to OIDC login", async () => {
      const guest = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      try {
        const page = await guest.newPage();
        page.setDefaultTimeout(12000);
        await page.goto(origin + "/about");
        const favorites = page.locator('a[href="/app/favorites"]').and(page.locator(":visible")).first();
        await Promise.all([page.waitForURL(url => url.origin + url.pathname === loginEndpoint), favorites.click()]);
        assert.equal(new URL(page.url()).searchParams.get("returnTo"), "/app/favorites");
        await page.getByRole("heading", { name: "Fixture OIDC login" }).waitFor();
      } finally { await guest.close(); }
    });

    await check("authenticated browser federated logout uses CSRF POST", async () => {
      const signedIn = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      try {
        await signedIn.addCookies([
          { name: "bfAccessToken", value: "fixture-alice", url: origin, httpOnly: true },
          { name: "bf-xsrf-token", value: "candidate-xsrf", url: origin },
        ]);
        const page = await signedIn.newPage();
        page.setDefaultTimeout(12000);
        await page.goto(origin + "/about");
        await page.getByRole("button", { name: "User menu", exact: true }).click();
        const logout = page.getByRole("button", { name: /sign out|log out|logout/i }).first();
        const submitted = page.waitForRequest(request => request.url().endsWith("/api/v1/user/auth/oidc/logout") && request.method() === "POST");
        await logout.click();
        const post = await submitted;
        assert.equal(new URLSearchParams(post.postData() ?? "").get("xsrf"), "candidate-xsrf");
        await page.getByRole("heading", { name: "About ByteForge" }).waitFor();
        await page.getByRole("button", { name: "User menu", exact: true }).waitFor({ state: "detached" });
        assert.ok(!(await signedIn.cookies()).some(cookie => cookie.name === "bfAccessToken"));
        assert.ok(requests.some(r => r.path === "/api/v1/user/auth/oidc/logout" && r.method === "POST" && r.xsrf === "candidate-xsrf"));
      } finally { await signedIn.close(); }
    });
  } finally { await browser.close(); }
}
