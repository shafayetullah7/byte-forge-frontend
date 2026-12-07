import { useLocation } from "@solidjs/router";
import { createEffect, ParentComponent, Errored, Show } from "solid-js";
import { Meta } from "@solidjs/meta";
import { httpStatus } from "@solidjs/web";
import { useVerifiedSession, goToLoginFromLocation, getSession } from "~/lib/auth";
import { ApiError } from "~/lib/api";

/** Prime the session query for client navigation; middleware guards documents. */
export const route = {
    preload: () => getSession(),
};

const ProtectedContent: ParentComponent = (props) => {
    const user = useVerifiedSession();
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
    return <Show when={user()}>{props.children}</Show>;
};

const ProtectedLayout: ParentComponent = (props) => {
    const location = useLocation();
    return (
        <Errored
            fallback={(readError, reset) => {
                const error = readError();
                // Preserve framework redirect control flow; never log raw response details.
                if (error instanceof Response) {
                    throw error;
                }

                // Handle auth errors that somehow got through
                if (error instanceof ApiError && error.statusCode === 401) {
                    goToLoginFromLocation(location.pathname, location.search);
                    return null;
                }

                const denied = error instanceof ApiError && error.statusCode === 403;
                const unavailable = error instanceof ApiError && error.statusCode === 503;
                httpStatus(denied ? 403 : unavailable ? 503 : 500);

                return (
                    <div class="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-forest-900">
                        <div class="text-center p-8 max-w-lg">
                            <h1 class="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                                {denied ? "Access denied" : unavailable ? "Service temporarily unavailable" : "Something went wrong"}
                            </h1>
                            <p class="text-gray-600 dark:text-gray-400 mb-6">
                                {denied ? "This account cannot access the requested page." : "Please try again."}
                            </p>
                            <button
                                onClick={() => { if (unavailable) window.location.reload(); else reset(); }}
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
            <ProtectedContent>{props.children}</ProtectedContent>
        </Errored>
    );
};

export default ProtectedLayout;
