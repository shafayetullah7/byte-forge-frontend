import { describe, expect, it } from "vitest";
import { DOCUMENT_UPLOAD_TYPES, IMAGE_UPLOAD_TYPES, MAX_MEDIA_BYTES, effectiveMediaLimitMB, parseMediaResponse, validateMediaFile, validateMediaId } from "./media-contract";

describe("media contract", () => {
  it("enforces the backend 3 MiB limit and narrower caller limits", () => {
    expect(effectiveMediaLimitMB(10)).toBe(3);
    expect(effectiveMediaLimitMB(1)).toBe(1);
    const file = { name: "photo.png", type: "image/png", size: MAX_MEDIA_BYTES };
    expect(() => validateMediaFile(file)).not.toThrow();
    expect(() => validateMediaFile({ ...file, size: MAX_MEDIA_BYTES + 1 })).toThrow();
    expect(() => validateMediaFile(file, IMAGE_UPLOAD_TYPES, 1)).toThrow();
  });
  it("rejects empty files, invalid names and inappropriate document MIME types", () => {
    expect(() => validateMediaFile({ name: "x.pdf", type: "application/pdf", size: 1 }, DOCUMENT_UPLOAD_TYPES)).not.toThrow();
    expect(() => validateMediaFile({ name: "x.pdf", type: "application/pdf", size: 1 }, IMAGE_UPLOAD_TYPES)).toThrow();
    expect(() => validateMediaFile({ name: " ", type: "image/png", size: 1 })).toThrow();
    expect(() => validateMediaFile({ name: "x.png", type: "image/png", size: 0 })).toThrow();
  });
  it("validates media identifiers and actual reference-count responses", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    const media = { id, fileName: "x.png", mimeType: "image/png", size: 100, url: "https://res.cloudinary.com/demo/image/upload/x.png", usesCount: 0, uses: null, createdAt: "2026-12-07T00:00:00Z", updatedAt: "2026-12-07T00:00:00Z" };
    expect(validateMediaId(id)).toBe(id);
    expect(() => validateMediaId("../x")).toThrow();
    expect(parseMediaResponse(media)).toEqual(media);
    expect(() => parseMediaResponse({ ...media, url: "javascript:alert(1)" })).toThrow();
    expect(() => parseMediaResponse({ ...media, usesCount: -1 })).toThrow();
  });
});
