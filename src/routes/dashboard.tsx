import RouteRedirect from "~/components/layout/RouteRedirect";
/**
 * Redirect old /dashboard route to new /app route
 * This maintains backward compatibility while migrating to the new route structure
 */
export default function DashboardRedirect() {
    return <RouteRedirect href="/app" />;
}
