import { createEffect, createSignal, onCleanup } from "solid-js";
import { authApi } from "~/lib/api/endpoints/user/auth.api";
import { useSession, getSession } from "~/lib/auth/session";
import { ApiError } from "~/lib/api/types";
import { refreshQueryKeys } from "~/lib/api/refresh-query-keys";

/** Schedule a best-effort refresh; the shared transport coordinates all refresh requests. */
export function useTokenRefresh() {
  const [isRefreshing, setIsRefreshing] = createSignal(false);
  const [lastRefreshTime, setLastRefreshTime] = createSignal<number | null>(
    null
  );
  const session = useSession();
  let refreshTimer: number | null = null;
  let refreshGeneration = 0;

  // Configuration
  const REFRESH_LEEWAY = 5 * 60 * 1000; // 5 minutes before expiry
  const TOKEN_LIFETIME = 15 * 60 * 1000; // 15 minutes (OIDC access token default)

  /**
   * Perform token refresh
   */
  const performRefresh = async () => {
    if (isRefreshing()) {
      return;
    }

    if (!session()) {
      return;
    }

    const generation = refreshGeneration;
    const userId = session()?.id;
    try {
      setIsRefreshing(true);
      await authApi.refreshOidcTokens();
      if (generation === refreshGeneration && session()?.id === userId) setLastRefreshTime(Date.now());
    } catch (error: unknown) {
      // Never clear cookies or logout from a background refresh failure. Recheck
      // the current session after a definitive rejection; a concurrent rotation
      // or account change may already have superseded this request.
      if (generation !== refreshGeneration || session()?.id !== userId) return;
      if (error instanceof ApiError && error.statusCode === 401) {
        await refreshQueryKeys([getSession.key]);
      }
      // Transient failures leave session state untouched. The next scheduled
      // attempt or authenticated request can recover.
    } finally {
      setIsRefreshing(false);
    }
  };

  /**
   * Schedule the next token refresh
   * @param tokenExpiryMs - Optional token expiry timestamp in ms. If not provided, uses current time + TOKEN_LIFETIME
   */
  const scheduleRefresh = (tokenExpiryMs?: number) => {
    // Clear any existing timer to prevent duplicate refreshes
    if (refreshTimer) {
      window.clearTimeout(refreshTimer);
      refreshTimer = null;
    }

    // Calculate time until refresh based on actual token expiry or default lifetime
    const now = Date.now();
    const expiryTime = tokenExpiryMs ?? now + TOKEN_LIFETIME;
    const timeUntilRefresh = Math.max(0, expiryTime - now - REFRESH_LEEWAY);

    const generation = ++refreshGeneration;
    refreshTimer = window.setTimeout(async () => {
      refreshTimer = null;
      if (generation !== refreshGeneration) return;
      await performRefresh();
      // Schedule the next refresh only if session still exists
      // This prevents continuing refresh attempts after logout or session expiry
      if (generation === refreshGeneration && session()) {
        scheduleRefresh();
      }
    }, timeUntilRefresh);
  };

  /**
   * Cancel any scheduled refresh
   */
  const cancelRefresh = () => {
    refreshGeneration++;
    if (refreshTimer) {
      window.clearTimeout(refreshTimer);
      refreshTimer = null;
    }
  };

  /**
   * Start the automatic refresh cycle
   * Call this when user is authenticated
   */
  const startRefreshCycle = () => {
    scheduleRefresh();
  };

  /**
   * Stop the automatic refresh cycle
   * Call this when user logs out
   */
  const stopRefreshCycle = () => {
    cancelRefresh();
    setLastRefreshTime(null);
  };

  // Cleanup on unmount
  onCleanup(() => {
    cancelRefresh();
  });

  return {
    /** Whether a refresh is currently in progress */
    get isRefreshing() { return isRefreshing(); },
    /** The timestamp of the last successful refresh */
    get lastRefreshTime() { return lastRefreshTime(); },
    /** Start the automatic refresh cycle */
    startRefreshCycle,
    /** Stop the automatic refresh cycle */
    stopRefreshCycle,
    /** Manually trigger a token refresh */
    refreshNow: performRefresh,
  };
}

/**
 * Hook to automatically manage token refresh based on session state.
 *
 * This is a higher-level hook that combines useTokenRefresh with useSession
 * to automatically start/stop the refresh cycle based on authentication state.
 *
 * @example
 * ```typescript
 * // In app.tsx or inside a Route component
 * useAutoTokenRefresh();
 * ```
 */
export function useAutoTokenRefresh() {
  const session = useSession();
  const { startRefreshCycle, stopRefreshCycle } = useTokenRefresh();

  createEffect(() => session()?.id, (userId) => {
    if (typeof window === "undefined") return;
    if (userId) {
      startRefreshCycle();
      return stopRefreshCycle;
    }
    stopRefreshCycle();
  });
}

/**
 * Provider component to automatically manage token refresh based on session state.
 *
 * This component wraps the useAutoTokenRefresh hook and can be used inside
 * the Router's root component to enable automatic token refresh for all routes.
 *
 * @example
 * ```typescript
 * // In app.tsx, inside Router root
 * <Router
 *   root={(props) => (
 *     <Suspense>
 *       <AutoTokenRefreshProvider />
 *       {props.children}
 *     </Suspense>
 *   )}
 * >
 *   <FileRoutes />
 * </Router>
 * ```
 */
export function AutoTokenRefreshProvider() {
  useAutoTokenRefresh();
  return null;
}

