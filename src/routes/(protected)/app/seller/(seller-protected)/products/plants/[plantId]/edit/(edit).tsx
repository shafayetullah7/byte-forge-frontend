import RouteRedirect from "~/components/layout/RouteRedirect";
import { useParams } from "@solidjs/router";

export default function EditPlantPage() {
  const params = useParams();
  return <RouteRedirect href={`/app/seller/products/plants/${params.plantId}`} />;
}
