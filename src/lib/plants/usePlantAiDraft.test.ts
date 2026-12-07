import { describe, expect, it, vi } from "vitest";
import { ApiError } from "~/lib/api/types";
import { resolvePlantAiErrorMessage } from "./usePlantAiDraft";

vi.mock("~/lib/api/endpoints/seller/plants.api", () => ({
  generatePlantDraft: vi.fn(),
  getPlantAiDraftStatus: vi.fn(),
}));

const t = (key: string) => key;
const prefix = "seller.products.newPlant.aiDraft.";

describe("plant AI draft error messages", () => {
  it("maps unexpected errors to the localized generic failure", () => {
    expect(resolvePlantAiErrorMessage(new Error("internal"), t)).toBe(prefix + "failed");
  });

  it.each([[429, "rateLimited"], [422, "rejected"]] as const)("maps HTTP %i to its localized error", (status, key) => {
    expect(resolvePlantAiErrorMessage(new ApiError("upstream message", status), t)).toBe(prefix + key);
  });

  it.each([[503, "disabled"], [400, "imageError"], [502, "failed"], [504, "failed"], [500, "failed"]] as const)("preserves HTTP %i messages and localized fallback", (status, key) => {
    expect(resolvePlantAiErrorMessage(new ApiError("API message", status), t)).toBe("API message");
    expect(resolvePlantAiErrorMessage(new ApiError("", status), t)).toBe(prefix + key);
  });
});
