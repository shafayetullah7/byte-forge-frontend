import { createSignal } from "solid-js";
import { useAction } from "@solidjs/router";
import { useNavigate } from "@solidjs/router";
import { useI18n } from "~/i18n";
import { toaster } from "~/components/ui/Toast";
import { showSubscriptionGateToast } from "~/lib/subscription/subscription-gate-ui";
import { invalidateAllPlantCaches } from "~/lib/api/endpoints/seller/plants.api";
import { PRODUCT_STATUS } from "~/lib/api/types/seller.types";
import {
  deletePlantAction,
  updatePlantStatusAction,
} from "~/lib/plants/plant-lifecycle.actions";

export type PlantLifecycleAction = "publish" | "archive" | "delete";

export function usePlantLifecycleActions() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const updateStatusTrigger = useAction(updatePlantStatusAction);
  const deletePlantTrigger = useAction(deletePlantAction);
  const [loading, setLoading] = createSignal(false);

  const publish = async (plantId: string) => {
    if (loading()) return false;
    setLoading(true);
    try {
      const result = await updateStatusTrigger({
        plantId,
        status: PRODUCT_STATUS.ACTIVE,
      });
      if (result?.success === true) {
        await invalidateAllPlantCaches(plantId);
        toaster.success(t("seller.products.plantOverview.publishSuccess"));
        return true;
      }
      if (result?.error?.code === "SUBSCRIPTION_REQUIRED") {
        showSubscriptionGateToast(
          t("seller.subscription.errors.publishRequiresSubscription"),
          t("seller.subscription.gate.viewSubscription"),
        );
        return false;
      }
      toaster.error(result?.error?.message ?? t("seller.products.plantOverview.publishFailed"));
      return false;
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("seller.products.plantOverview.publishFailed"));
      return false;
    } finally {
      setLoading(false);
    }
  };

  const archive = async (plantId: string) => {
    if (loading()) return false;
    setLoading(true);
    try {
      const result = await updateStatusTrigger({
        plantId,
        status: PRODUCT_STATUS.ARCHIVED,
      });
      if (result?.success === true) {
        await invalidateAllPlantCaches(plantId);
        toaster.success(t("seller.products.plantOverview.archiveSuccess"));
        return true;
      }
      toaster.error(result?.error?.message ?? t("seller.products.plantOverview.archiveFailed"));
      return false;
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("seller.products.plantOverview.archiveFailed"));
      return false;
    } finally {
      setLoading(false);
    }
  };

  const remove = async (plantId: string) => {
    if (loading()) return false;
    setLoading(true);
    try {
      const result = await deletePlantTrigger({ plantId });
      if (result?.success === true) {
        await invalidateAllPlantCaches(plantId);
        toaster.success(t("seller.products.plantOverview.deleteSuccess"));
        navigate("/app/seller/products/plants");
        return true;
      }
      toaster.error(result?.error?.message ?? t("seller.products.plantOverview.deleteFailed"));
      return false;
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("seller.products.plantOverview.deleteFailed"));
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    publish,
    archive,
    remove,
  };
}
