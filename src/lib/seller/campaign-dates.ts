/**
 * Campaign schedules are whole calendar days in the marketplace's time zone
 * (Bangladesh, UTC+6, no daylight saving). A campaign runs from 00:00 on its
 * start day to the last millisecond of its end day, so a one-day campaign has
 * the same start and end date. Formatting is pinned to the same zone so the
 * server render and the browser agree on the day.
 */
export const CAMPAIGN_TIME_ZONE = "Asia/Dhaka";
const CAMPAIGN_UTC_OFFSET = "+06:00";
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** The campaign-zone calendar day (YYYY-MM-DD) of a stored timestamp. */
export function campaignDateInput(iso: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  // en-CA formats as YYYY-MM-DD.
  return date.toLocaleDateString("en-CA", { timeZone: CAMPAIGN_TIME_ZONE });
}

function dayBoundary(input: string, time: string): string {
  if (!DATE_ONLY.test(input)) return new Date(input).toISOString();
  return new Date(`${input}T${time}${CAMPAIGN_UTC_OFFSET}`).toISOString();
}

/** Start of the chosen day; an unchanged day keeps the stored timestamp. */
export function campaignStartValue(input: string, original?: string): string {
  if (original && campaignDateInput(original) === input) return original;
  return dayBoundary(input, "00:00:00.000");
}

/** End of the chosen day; an unchanged day keeps the stored timestamp. */
export function campaignEndValue(input: string, original?: string): string {
  if (original && campaignDateInput(original) === input) return original;
  return dayBoundary(input, "23:59:59.999");
}

/** Display a campaign date as its campaign-zone calendar day. */
export function formatCampaignDate(iso: string, locale = "en-US"): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "";
  return date.toLocaleDateString(locale, { timeZone: CAMPAIGN_TIME_ZONE, year: "numeric", month: "short", day: "numeric" });
}
