import { describe, expect, it } from "vitest";
import {
  cloudinaryBlurPlaceholder,
  cloudinarySrcSet,
  cloudinaryUrl,
} from "./cloudinary-url";

const SAMPLE_URL =
  "https://res.cloudinary.com/demo/image/upload/v1234567890/sample.jpg";

describe("cloudinaryUrl", () => {
  it("injects preset transforms after /upload/", () => {
    expect(cloudinaryUrl(SAMPLE_URL, "card")).toBe(
      "https://res.cloudinary.com/demo/image/upload/w_400,h_400,c_fill,f_auto,q_auto/v1234567890/sample.jpg",
    );
  });

  it("returns empty string for nullish urls", () => {
    expect(cloudinaryUrl(null, "card")).toBe("");
    expect(cloudinaryUrl(undefined, "card")).toBe("");
  });

  it("rejects unsafe media and does not transform lookalike hosts or query-only matches", () => {
    expect(cloudinaryUrl("javascript:alert(1)", "card")).toBe("");
    expect(cloudinaryUrl("data:text/html,example", "card")).toBe("");
    expect(cloudinaryUrl("/images/local.png", "card")).toBe("/images/local.png");
    for (const url of [
      "https://res.cloudinary.com.evil.example/demo/image/upload/sample.jpg",
      "https://other.example/image?url=https://res.cloudinary.com/demo/upload/sample.jpg",
      "https://res.cloudinary.com/demo/image?path=/upload/sample.jpg",
    ]) {
      expect(cloudinaryUrl(url, "card")).toBe(url);
      expect(cloudinaryBlurPlaceholder(url)).toBe("");
      expect(cloudinarySrcSet(url, "card")).toBeUndefined();
    }
  });

  it("passes through non-Cloudinary urls", () => {
    const external = "https://images.unsplash.com/photo-123?w=400";
    expect(cloudinaryUrl(external, "card")).toBe(external);
  });
});

describe("cloudinaryBlurPlaceholder", () => {
  it("builds a tiny blurred transform", () => {
    expect(cloudinaryBlurPlaceholder(SAMPLE_URL)).toBe(
      "https://res.cloudinary.com/demo/image/upload/e_blur:1000,q_1,w_50/v1234567890/sample.jpg",
    );
  });
});

describe("cloudinarySrcSet", () => {
  it("builds width-descriptor srcset for Cloudinary urls", () => {
    const srcset = cloudinarySrcSet(SAMPLE_URL, "thumb");
    expect(srcset).toContain("120w");
    expect(srcset).toContain("240w");
  });

  it("returns undefined for non-Cloudinary urls", () => {
    expect(
      cloudinarySrcSet("https://images.unsplash.com/photo-123", "thumb"),
    ).toBeUndefined();
  });
});
