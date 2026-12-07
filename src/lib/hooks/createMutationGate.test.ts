import { describe, expect, it } from "vitest";
import { createRoot, flush } from "solid-js";
import { createMutationGate } from "./createMutationGate";

describe("createMutationGate", () => {
  it("blocks synchronous duplicate and competing submissions", async () => {
    const gate = createRoot(() => createMutationGate<"save" | "delete">());
    expect(gate.tryStart("save")).toBe(true);
    expect(gate.tryStart("save")).toBe(false);
    expect(gate.tryStart("delete")).toBe(false);
    await flush();
    expect(gate.pending()).toBe("save");
    gate.finish();
    await flush();
    expect(gate.pending()).toBeNull();
    expect(gate.tryStart("delete")).toBe(true);
    gate.finish();
    await flush();
  });
  it("preserves structured pending state", async () => {
    const gate = createRoot(() => createMutationGate<{ ids: string[] }>());
    const input = { ids: ["a", "b"] };
    expect(gate.tryStart(input)).toBe(true);
    await flush();
    expect(gate.pending()).toEqual(input);
    gate.finish();
    await flush();
    expect(gate.pending()).toBeNull();
  });
  it("permits another mutation immediately after release, even before a flush", async () => {
    const gate = createRoot(() => createMutationGate<"save" | "delete">());
    expect(gate.tryStart("save")).toBe(true);
    gate.finish();
    expect(gate.tryStart("delete")).toBe(true);
    await flush();
    expect(gate.pending()).toBe("delete");
    gate.finish();
    await flush();
  });
});
