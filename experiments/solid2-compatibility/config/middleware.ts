import type { StartMiddleware } from "@solidjs/vite-plugin";

const fixtureMiddleware: StartMiddleware = async (event, next) => {
  const path = new URL(event.request.url).pathname;
  if (path === "/fixture-redirect") return new Response(null, { status: 302, headers: { Location: "/plants/fern" } });
  if (path === "/fixture-error") return new Response("fixture error", { status: 422 });
  const response = await next();
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "private, no-store");
  headers.append("Vary", "Cookie");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
};
export default [fixtureMiddleware];
