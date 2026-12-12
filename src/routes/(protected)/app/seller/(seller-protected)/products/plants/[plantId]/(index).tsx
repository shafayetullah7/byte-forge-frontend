import { normalizeBoundaryError } from "~/components/errors";
import { Show, createMemo } from "solid-js";
import { Errored } from "solid-js";
import { useParams } from "@solidjs/router";
import { getPlantById } from "~/lib/api/endpoints/seller/plants.api";
import { usePlantSectionEdit } from "~/lib/plants/usePlantSectionEdit";
import { useI18n } from "~/i18n";
import { usePlantOverviewData } from "./hooks/usePlantOverviewData";
import { PlantIdentitySection } from "./components/overview/PlantIdentitySection";
import { CategoryTagsSection } from "./components/overview/CategoryTagsSection";
import { ClassificationSection } from "./components/overview/ClassificationSection";
import { CareRequirementsSection } from "./components/overview/CareRequirementsSection";
import { CareInstructionsPreview } from "./components/overview/CareInstructionsPreview";
import { PricingInventorySection } from "./components/overview/PricingInventorySection";
import { CareProfileSidebar } from "./components/overview/CareProfileSidebar";
import { VariantPreviewSection } from "./components/overview/VariantPreviewSection";
import { PlantMetadataSection } from "./components/overview/PlantMetadataSection";
import { PlantQuickActionsPanel } from "./components/overview/PlantQuickActionsPanel";

export default function OverviewRoute() {
  const { t } = useI18n();
  const params = useParams();

  const plant = createMemo(
    () => getPlantById(params.plantId as string),
    { deferStream: true },
  );

  const sectionEdit = usePlantSectionEdit(() => params.plantId as string, plant);
  const overview = usePlantOverviewData(plant);

  return (
    <Errored
      fallback={(error) => (
        <div class="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
          <p class="text-sm text-amber-700 dark:text-amber-300">
            {t("seller.products.plantDetail.loadFailed")}: {normalizeBoundaryError(error()).message}
          </p>
        </div>
      )}
    >
      <Show when={plant()}>
        {(plantData) => {
          // Read through the accessor in JSX: a value captured here would freeze
          // at first render and miss the refetch after a section save.

          return (
            <div class="space-y-6">
              <PlantIdentitySection
                plant={plantData()}
                sectionEdit={sectionEdit}
                enName={overview.enName()}
                enShortDescription={overview.enShortDescription()}
                enDescription={overview.enDescription()}
                bnShortDescription={overview.bnShortDescription()}
                bnDescription={overview.bnDescription()}
                scientificName={overview.scientificName()}
                hasBnContent={overview.hasBnContent()}
              />

              <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div class="lg:col-span-2 space-y-6">
                  <CategoryTagsSection
                    plant={plantData()}
                    sectionEdit={sectionEdit}
                    categoryEn={overview.categoryEn()}
                    categoryBn={overview.categoryBn()}
                    knownPlantTags={overview.knownPlantTags}
                  />

                  <ClassificationSection
                    plant={plantData()}
                    sectionEdit={sectionEdit}
                    plantDetailsEn={overview.plantDetailsEn}
                    plantDetailsBn={overview.plantDetailsBn}
                  />

                  <Show when={plantData().plantDetails}>
                    {(details) => (
                      <CareRequirementsSection
                        plant={plantData()}
                        sectionEdit={sectionEdit}
                        plantDetails={details()}
                        careEn={overview.careEn}
                        careBn={overview.careBn}
                      />
                    )}
                  </Show>

                  <CareInstructionsPreview
                    plantId={plantData().id}
                    careEn={overview.careEn}
                    careBn={overview.careBn}
                  />

                  <PricingInventorySection
                    plant={plantData()}
                    priceRange={overview.priceRange()}
                    totalStock={overview.totalStock()}
                    inventoryLabel={overview.inventoryStatus().label}
                    inventoryVariant={overview.inventoryStatus().variant}
                  />
                </div>

                <div class="space-y-6">
                  <Show when={plantData().plantDetails}>
                    {(details) => <CareProfileSidebar plantDetails={details()} />}
                  </Show>
                  <VariantPreviewSection plant={plantData()} />
                  <PlantMetadataSection plant={plantData()} />
                  <PlantQuickActionsPanel plant={plantData()} enName={overview.enName()} />
                </div>
              </div>
            </div>
          );
        }}
      </Show>
    </Errored>
  );
}
