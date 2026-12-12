export const STRIPE_CHECKOUT_PENDING_KEY = "bf-stripe-checkout-pending";

// Storage can be blocked by browser privacy settings; this is only a UX hint.
export function markStripeCheckoutPending() {
  try { if (typeof sessionStorage !== "undefined") sessionStorage.setItem(STRIPE_CHECKOUT_PENDING_KEY, "1"); } catch { /* storage unavailable */ }
}

export function clearStripeCheckoutPending() {
  try { if (typeof sessionStorage !== "undefined") sessionStorage.removeItem(STRIPE_CHECKOUT_PENDING_KEY); } catch { /* storage unavailable */ }
}

export function isStripeCheckoutPending(): boolean {
  try { return typeof sessionStorage !== "undefined" && sessionStorage.getItem(STRIPE_CHECKOUT_PENDING_KEY) === "1"; } catch { return false; }
}
