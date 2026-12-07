import { describe, expect, it } from "vitest";
import { readSuccessfulBody, readSuccessfulJson } from "./read-successful-response";

describe("API success response decoding", () => {
  it("unwraps data and retains metadata when explicitly requested", async () => {
    const body = { success: true, message: "OK", data: [{ id: "a" }], meta: { page: 1, limit: 10, total: 1, pages: 1 } };
    expect(await readSuccessfulJson(Response.json(body))).toEqual(body.data);
    expect(await readSuccessfulJson(Response.json(body), false)).toEqual(body);
  });

  it("preserves null, primitives and bare arrays", async () => {
    expect(await readSuccessfulJson(Response.json({ success: true, data: null }))).toBeNull();
    expect(await readSuccessfulJson(Response.json(false))).toBe(false);
    expect(await readSuccessfulJson(Response.json([1, 2]))).toEqual([1, 2]);
  });

  it("rejects malformed or empty JSON instead of creating a successful object", async () => {
    await expect(readSuccessfulJson(new Response("<html>gateway</html>"))).rejects.toMatchObject({ name: "ApiError", statusCode: 200 });
    await expect(readSuccessfulJson(new Response(null, { status: 204 }))).rejects.toMatchObject({ name: "ApiError", statusCode: 204 });
  });

  it("rejects an explicit failure envelope even on a successful HTTP status", async () => {
    await expect(readSuccessfulJson(Response.json({ success: false, message: "Rejected", error: { code: "CONFLICT" } }), false)).rejects.toMatchObject({
      name: "ApiError", message: "Rejected", response: { error: { code: "CONFLICT" } },
    });
  });

  it("decodes text and binary bodies without a JSON assertion", async () => {
    expect(await readSuccessfulBody(new Response("hello"), "text")).toBe("hello");
    const body = await readSuccessfulBody(new Response("binary"), "blob");
    expect(body).toBeInstanceOf(Blob);
    if (!(body instanceof Blob)) throw new Error("Expected Blob");
    expect(await body.text()).toBe("binary");
  });

  it("returns undefined for explicitly ignored successful responses", async () => {
    expect(await readSuccessfulBody(new Response(null, { status: 204 }), "void")).toBeUndefined();
    expect(await readSuccessfulBody(Response.json({ success: true, data: {} }), "void")).toBeUndefined();
  });
});
