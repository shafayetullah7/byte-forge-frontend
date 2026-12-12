import { createEmptyForm, toCreatePlantDto } from "~/lib/types/plant-form";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "~/lib/api/types";
import { buildPlantSubmissionDto, normalizePlantSubmissionError } from "./plant-wizard-actions";

vi.mock("@solidjs/router", () => ({ formAction: (fn: unknown) => fn }));
vi.mock("~/lib/api/endpoints/seller/plants.api", () => ({ createPlant: vi.fn() }));

describe("plant submission action helpers", () => {
  it("sets draft and active status without mutating the submitted DTO", () => {
    const dto = toCreatePlantDto({ ...createEmptyForm(), thumbnail: { id: "thumbnail", url: null }, status: "ARCHIVED", slug: "plant" });
    expect(buildPlantSubmissionDto({ dto, saveAsDraft: true })).toMatchObject({ status: "DRAFT", slug: "plant" });
    expect(buildPlantSubmissionDto({ dto, saveAsDraft: false })).toMatchObject({ status: "ACTIVE", slug: "plant" });
    expect(dto.status).toBe("ARCHIVED");
  });

  it("preserves nested validation errors and quota codes", () => {
    const validationErrors = [{ field: "slug", message: "Required" }];
    const result = normalizePlantSubmissionError(new ApiError("Invalid", 422, {
      success: false, message: "Validation failed", error: { code: "QUOTA_EXCEEDED", validationErrors },
    }));
    expect(result).toEqual({ message: "Validation failed", statusCode: 422, code: "QUOTA_EXCEEDED", validationErrors });
  });

  it("preserves flat validation errors and string codes", () => {
    const validationErrors = [{ field: "thumbnail", message: "Required" }];
    expect(normalizePlantSubmissionError(new ApiError("Invalid", 400, {
      success: false, message: "Invalid", error: "VALIDATION_ERROR", validationErrors,
    }))).toMatchObject({ code: "VALIDATION_ERROR", validationErrors });
  });

  it("handles unknown thrown values safely", () => {
    expect(normalizePlantSubmissionError(null).message).toBe("Failed to save plant");
    expect(normalizePlantSubmissionError(new Error("Network failure")).message).toBe("Network failure");
  });
});
