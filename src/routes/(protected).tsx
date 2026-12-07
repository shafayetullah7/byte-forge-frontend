import { useLocation } from "@solidjs/router";
import { createEffect, ParentComponent, Errored, Show } from "solid-js";
import { Meta } from "@solidjs/meta";
import { useSession, goToLoginFromLocation, getSession } from "~/lib/auth";
import { ApiError } from "~/lib/api";

/** Prime the session query for client navigation; middleware guards documents. */
export const route = {
    preload: () => getSession(),
};

const ProtectedLayout: ParentComponent = (props) => {
    const user = useSession();
    const location = useLocation();

    // Client-side backup guard (for client-side navigation)
    createEffect(() => [user(), location.pathname, location.search] as const, ([userData, pathname, search]) => {

        // Don't do anything while loading (undefined state)
        if (userData === undefined) return;

        // If userData is explicitly null, user is not logged in → OIDC login
        if (userData === null) {
            goToLoginFromLocation(pathname, search);
        }
    });
    return (
        <Errored
            fallback={(readError, reset) => {
                const error = readError();
                // Log error for debugging
                console.error("[ProtectedLayout ErrorBoundary] Caught error:", error);
                console.error("[ProtectedLayout ErrorBoundary] Error type:", error?.constructor?.name);
                console.error("[ProtectedLayout ErrorBoundary] Error stack:", (error instanceof Error ? error.stack : undefined));

                // Fix #3: Don't catch Response objects (SSR redirects)
                if (error instanceof Response) {
                    throw error;
                }

                // Handle auth errors that somehow got through
                if (error instanceof ApiError && error.statusCode === 401) {
                    goToLoginFromLocation(location.pathname, location.search);
                    return null;
                }

                // Show error screen for other errors
                const errorMessage = error instanceof Error
                    ? error.message
                    : typeof error === "string"
                        ? error
                        : "An unexpected error occurred";

                return (
                    <div class="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-forest-900">
                        <div class="text-center p-8 max-w-lg">
                            <h1 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                                Something went wrong
                            </h1>
                            <p class="text-gray-600 dark:text-gray-400 mb-6">
                                {errorMessage}
                            </p>
                            <div class="mb-6 p-4 bg-gray-100 dark:bg-forest-800 rounded-lg text-left overflow-auto max-h-64">
                                <p class="text-xs font-mono text-gray-700 dark:text-gray-300 break-all whitespace-pre-wrap">
                                    {(error instanceof Error ? error.stack : undefined) || JSON.stringify(error, null, 2)}
                                </p>
                            </div>
                            <button
                                onClick={reset}
                                class="px-4 py-2 bg-terracotta-600 text-white rounded-lg hover:bg-terracotta-700 transition-colors"
                            >
                                Try again
                            </button>
                        </div>
                    </div>
                );
            }}
        >
            <Meta name="robots" content="noindex, nofollow" />
            <Show when={user()}>{props.children}</Show>
        </Errored>
    );
};

export default ProtectedLayout;
