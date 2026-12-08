import { query, createAsync, action } from "@solidjs/router";
import { isUnauthorizedSessionError } from "./session-errors";
import { authApi } from "~/lib/api/endpoints/user/auth.api";
import { invalidateAllCart } from "~/lib/api/endpoints/buyer/cart.api";
import { invalidateWishlist } from "~/lib/api/endpoints/buyer/wishlist.api";
import { invalidateAllAddresses } from "~/lib/api/endpoints/buyer/address.api";
import { invalidateAllOrders } from "~/lib/api/endpoints/buyer/orders.api";

/**
 * Session Management for ByteForge Frontend
 *
 * OIDC-only: session is resolved via the API resource server (`oidc-check`).
 * Access tokens live in HTTP-only cookies on the API host (`bfAccessToken`).
 */

function logSessionCheckFailure(error: unknown): void {
  if (!import.meta.env.DEV) return;
  const message = error instanceof Error ? error.message : String(error);
  console.warn("[Auth] oidc-check failed:", message);
}

export const getSession = query(async () => {
  "use server";
  try {
    return await authApi.oidcCheck();
  } catch (error) {
    logSessionCheckFailure(error);
    if (isUnauthorizedSessionError(error)) return null;
    throw error;
  }
}, "user-session");

export const logoutAction = action(async (): Promise<{ success: boolean }> => {
  "use server";
  try {
    await authApi.logout();
  } catch (error: unknown) {
    if (!isUnauthorizedSessionError(error)) {
      console.error("[Auth] Logout API error:", error);
      return { success: false };
    }
  }

  const { revalidate } = await import("@solidjs/router");
  await revalidate("user-session");

  try {
    await authApi.oidcCheck(undefined, false);
    return { success: false };
  } catch (error) {
    if (!isUnauthorizedSessionError(error)) return { success: false };
    invalidateAllCart();
    invalidateWishlist();
    invalidateAllOrders();
    invalidateAllAddresses();
    return { success: true };
  }
}, "logout-action");

export const performLogout = async (): Promise<boolean> => {
  const result = await logoutAction();
  return result.success;
};

export const useSession = () => createAsync(() => getSession(), { deferStream: true });
