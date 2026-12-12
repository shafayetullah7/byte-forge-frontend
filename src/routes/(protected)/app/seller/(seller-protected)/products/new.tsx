import RouteRedirect from "~/components/layout/RouteRedirect";
/** Legacy path — product creation is plants-only for now. */
export default function AddProductRedirect() {
  return <RouteRedirect href="/app/seller/products/plants/new" />;
}
