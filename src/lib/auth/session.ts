import { createMemo } from "solid-js";
import { getRequestEvent } from "@solidjs/web";
import { authUserSchema } from "~/lib/api/types/auth.types";
import { confirmLocalLogout } from "./local-logout";
import { query, action } from "@solidjs/router";
import { authApi } from "~/lib/api/endpoints/user/auth.api";
import { invalidateAllCart } from "~/lib/api/endpoints/buyer/cart.api";
import { invalidateWishlist } from "~/lib/api/endpoints/buyer/wishlist.api";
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
    const event = getRequestEvent();
    if (event?.locals.localLogoutConfirmed === true) return null;
    const verified = authUserSchema.safeParse(event?.locals.verifiedPageSession);
    if (verified.success) return verified.data;
    return await authApi.oidcCheck();
  } catch (error) {
    logSessionCheckFailure(error);
    return null;
  }
}, "user-session");

export const logoutAction = action(async (): Promise<{ success: boolean }> => {
  "use server";
  const success = await confirmLocalLogout(authApi.logout);
  if (!success) return { success: false };

  // The backend acknowledgement confirms cookie clearing; the incoming SSR
  // Cookie header still reflects the old session and cannot verify logout.
  const event = getRequestEvent();
  if (event) {
    delete event.locals.verifiedPageSession;
    event.locals.isAuthenticated = false;
    event.locals.localLogoutConfirmed = true;
  }
  const { revalidate } = await import("@solidjs/router");
  await revalidate("user-session");
  invalidateAllCart();
  invalidateWishlist();
  invalidateAllOrders();
  return { success: true };
}, "logout-action");

export const performLogout = async (): Promise<boolean> => {
  const result = await logoutAction();
  return result.success;
};

export const useSession = () => createMemo(() => getSession(), { deferStream: true });
