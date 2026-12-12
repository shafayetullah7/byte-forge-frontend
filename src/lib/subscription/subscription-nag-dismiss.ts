export const SUBSCRIPTION_NAG_DISMISSED_KEY = "bf-subscription-nag-dismissed";

export function isSubscriptionNagDismissedForSession(): boolean {
  try {
    return typeof sessionStorage !== "undefined" && sessionStorage.getItem(SUBSCRIPTION_NAG_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

export function dismissSubscriptionNagForSession() {
  try {
    if (typeof sessionStorage !== "undefined") sessionStorage.setItem(SUBSCRIPTION_NAG_DISMISSED_KEY, "1");
  } catch {
    // Dismissal is a UX preference; unavailable storage must not block the seller.
  }
}
