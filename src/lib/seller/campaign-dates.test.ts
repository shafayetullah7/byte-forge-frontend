import { describe, expect, it } from "vitest";
import { campaignDateInput, campaignEndValue, campaignStartValue, formatCampaignDate } from "./campaign-dates";
import { isCampaignSubmitReady, validateCampaignDraft } from "./content-form-validation";

describe("campaign dates are whole days in Bangladesh time", () => {
  it("starts at local midnight and ends at the last moment of the end day", () => {
    // Regression: the end date was sent as midnight UTC, 18 hours early in Bangladesh.
    expect(campaignStartValue("2026-12-08")).toBe("2026-12-07T18:00:00.000Z");
    expect(campaignEndValue("2026-12-08")).toBe("2026-12-08T17:59:59.999Z");
  });
  it("allows a one-day campaign and rejects an end before the start", () => {
    expect(Date.parse(campaignEndValue("2026-12-08")) > Date.parse(campaignStartValue("2026-12-08"))).toBe(true);
    const msgs = { enTitleRequired: "en", bnTitleRequired: "bn" };
    const translations = { en: { title: "Sale", description: "" }, bn: { title: "সেল", description: "" } } as never;
    expect(validateCampaignDraft({ translations, startDate: "2026-12-08", endDate: "2026-12-08" }, msgs).endDate).toBeUndefined();
    expect(isCampaignSubmitReady({ translations, startDate: "2026-12-08", endDate: "2026-12-08" })).toBe(true);
    expect(validateCampaignDraft({ translations, startDate: "2026-12-08", endDate: "2026-12-07" }, msgs).endDate).toBeDefined();
  });
  it("reads stored timestamps back as the Bangladesh calendar day", () => {
    expect(campaignDateInput(campaignStartValue("2026-12-08"))).toBe("2026-12-08");
    expect(campaignDateInput(campaignEndValue("2026-12-08"))).toBe("2026-12-08");
    expect(campaignDateInput("2026-12-08T00:00:00.000Z")).toBe("2026-12-08");
    expect(formatCampaignDate(campaignStartValue("2026-12-08"))).toBe("Dec 8, 2026");
  });
  it("keeps the stored timestamp when the day is unchanged", () => {
    expect(campaignStartValue("2026-12-08", "2026-12-08T03:00:00.000Z")).toBe("2026-12-08T03:00:00.000Z");
    expect(campaignEndValue("2026-12-09", "2026-12-08T03:00:00.000Z")).toBe("2026-12-09T17:59:59.999Z");
  });
});
