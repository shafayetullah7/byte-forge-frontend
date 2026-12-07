/** SQL returns rounded decimal strings. Avoid floating-point conversion or hiding zero. */
export function formatAnalyticsRevenue(value: string): string {
  const [whole, fraction] = value.split(".");
  const integer = new Intl.NumberFormat("en-BD").format(BigInt(whole));
  return `৳${integer}.${fraction}`;
}
