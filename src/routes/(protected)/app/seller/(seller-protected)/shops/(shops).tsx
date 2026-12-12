import RouteRedirect from "~/components/layout/RouteRedirect";
/** Single-shop model: legacy route redirects to My Shop. */
export default function ShopsPage() {
  return <RouteRedirect href="/app/seller/my-shop" />;
}
