import { createMemo } from "solid-js";
import { getRequestEvent } from "@solidjs/web";
import { verifySession, readOptionalSession } from "./session-verification";
import { authUserSchema } from "~/lib/api/types/auth.types";
import { confirmLocalLogout, clearAfterConfirmedLogout } from "./local-logout";
import { query, formAction } from "@solidjs/router";
import { authApi } from "~/lib/api/endpoints/user/auth.api";
import { notifySessionChange } from "./session-sync";
import { withBrowserRefreshLock } from "~/lib/api/browser-refresh-lock";

/**
 * Session Management for ByteForge Frontend
 *
 * OIDC-only: session is resolved via the API resource server (`oidc-check`).
 * Access tokens live in HTTP-only cookies on the API host (`bfAccessToken`).
 */

export const getSession = query(async () => {
  "use server";
  const event = getRequestEvent();
  if (event?.locals.localLogoutConfirmed === true) return null;
  const verified = authUserSchema.safeParse(event?.locals.verifiedPageSession);
  if (verified.success) return verified.data;
  return verifySession(() => authApi.oidcCheck());
}, "user-session");

export const logoutAction = formAction(async (): Promise<{ success: boolean }> => {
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
  return { success: true };
}, "logout-action");

export const performLogout = (): Promise<boolean> =>
  withBrowserRefreshLock(async () => {
    // Wait for earlier browser refresh responses to settle before clearing
    // cookies. Keep the lock until the logout action is acknowledged.
    const result = await logoutAction();
    return clearAfterConfirmedLogout(result?.success === true, () => {
      query.clear();
      notifySessionChange();
    });
  });

/** Required-session consumers must preserve denials and temporary failures. */
export const useVerifiedSession = () => createMemo(() => getSession(), { deferStream: true });

/** Optional public UI projection, not an authorization decision. */
export const useSession = () => createMemo(() => readOptionalSession(() => getSession()), { deferStream: true });
