import { describe, expect, it } from "vitest";
import { campaignDateValue, contentListSchema, createArticleSchema, createCampaignSchema, draftTranslations, updateArticleSchema, updateCampaignSchema } from "./content-contract";

describe("seller content contracts", () => {
  it("permits English-only drafts without sending empty Bangla translations", () => {
    const translations = draftTranslations({ en: { title: " Plant ", body: "" }, bn: { title: "", body: " " } });
    expect(createArticleSchema.parse({ translations }).translations).toEqual({ en: { title: "Plant", body: "" } });
    expect(draftTranslations({ en: { title: "Plant" }, bn: { title: "Bangla" } }).bn).toBeDefined();
  });
  it("validates article boundaries and partial locale updates", () => {
    expect(createArticleSchema.safeParse({ translations: { en: { title: "A", body: "x".repeat(100001) } } }).success).toBe(false);
    expect(updateArticleSchema.parse({ coverImageId: null, translations: { bn: { title: "B" } } })).toEqual({ coverImageId: null, translations: { bn: { title: "B" } } });
    expect(updateArticleSchema.safeParse({ readMinutes: 0 }).success).toBe(false);
  });
  it("rejects invalid campaign dates, types and discounts", () => {
    const value = { type: "DISCOUNT", startDate: "2026-12-08T00:00:00Z", endDate: "2026-12-09T00:00:00Z", translations: { en: { title: "Sale" } } };
    expect(createCampaignSchema.safeParse(value).success).toBe(true);
    expect(createCampaignSchema.safeParse({ ...value, endDate: value.startDate }).success).toBe(false);
    expect(createCampaignSchema.safeParse({ ...value, type: "OTHER" }).success).toBe(false);
    expect(updateCampaignSchema.safeParse({ discountPercent: 101 }).success).toBe(false);
    expect(updateCampaignSchema.parse({ bannerId: null })).toEqual({ bannerId: null });
  });
  it("preserves unchanged schedule timestamps and validates list filters", () => {
    expect(campaignDateValue("2026-12-08", "2026-12-08T14:00:00.000Z")).toBe("2026-12-08T14:00:00.000Z");
    expect(campaignDateValue("2026-12-09", "2026-12-08T14:00:00.000Z")).toBe("2026-12-09T00:00:00.000Z");
    expect(contentListSchema.safeParse({ moderationStatus: "UNKNOWN" }).success).toBe(false);
  });
});
