import { createEffect, Show, createMemo, For } from "solid-js";
import { PlusIcon } from "~/components/icons";
import type { SelectOption } from "~/components/ui/Select";
import type { Translator } from "~/i18n";
import type { PlantVariantForm } from "~/lib/types/plant-form";
import { collectVariantWarnings } from "~/lib/plants/variant-catalog";
import { VariantCatalogRow } from "./VariantCatalogRow";

export type VariantStore = PlantVariantForm;

export interface VariantCatalogFieldsProps {
  variants: VariantStore[];
  setVariants: (fn: (v: VariantStore[]) => VariantStore[]) => void;
  addVariant: () => void;
  duplicateVariant: (index: number) => void;
  removeVariant: (index: number) => void;
  errors: Record<string, string>;
  growthStageOptions: SelectOption[];
  plantFormOptions: SelectOption[];
  variegationOptions: SelectOption[];
  leafDensityOptions: SelectOption[];
  propagationTypeOptions: SelectOption[];
  containerTypeOptions: SelectOption[];
  stockFieldsDisabled?: boolean;
  inventoryLinkHref?: string;
  variantFilterId?: string;
  hideToolbar?: boolean;
  hideIntro?: boolean;
  t: Translator;
  onWarningChange: (hasWarning: boolean, missingFields: string[]) => void;
}

export function VariantCatalogFields(props: VariantCatalogFieldsProps) {
  const visibleVariants = createMemo(() => {
    if (!props.variantFilterId) return props.variants;
    return props.variants.filter((v) => v.id === props.variantFilterId);
  });
  const missingFields = createMemo(() => collectVariantWarnings(props.variants, props.t));

  let prevWarnings: string[] = [];
  createEffect(missingFields, (missing) => {
    const hasChanged = missing.length !== prevWarnings.length ||
      missing.some((m, i) => m !== prevWarnings[i]);
    if (hasChanged) {
      prevWarnings = [...missing];
      props.onWarningChange(missing.length > 0, missing);
    }
  });

  return (
    <div class="space-y-6">
      <style>{`
        .variant-details > summary::-webkit-details-marker { display: none; }
        .variant-details > summary::marker { display: none; }
        .variant-details[open] > summary .chevron-icon { transform: rotate(180deg); }
      `}</style>

      {/* Section Intro */}
      <Show when={!props.hideIntro}>
      <div class="bg-forest-50 dark:bg-forest-900/20 border border-forest-200 dark:border-forest-700 rounded-xl p-4">
        <div class="flex items-start gap-3">
          <span class="text-xl flex-shrink-0">💰</span>
          <div>
            <h4 class="text-sm font-semibold text-forest-900 dark:text-forest-100 mb-1">
              {props.t("seller.products.newPlant.step4Title")}
            </h4>
            <p class="text-xs text-forest-700 dark:text-forest-300 leading-relaxed">
              {props.t("seller.products.newPlant.step4Description")}
            </p>
          </div>
        </div>
      </div>
      </Show>
      <Show when={props.errors["variants"]}>
        <p class="text-xs text-red-600 dark:text-red-400 font-medium">
          {props.errors["variants"]}
        </p>
      </Show>
      <Show when={props.errors["baseVariant"]}>
        <p class="text-xs text-red-600 dark:text-red-400 font-medium">
          {props.errors["baseVariant"]}
        </p>
      </Show>

      {/* Quick Actions Toolbar */}
      <Show when={!props.hideToolbar}>
        <div class="flex items-center gap-3">
          <button
            type="button"
            onClick={() => props.addVariant()}
            class="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-cream-200 dark:border-forest-600 text-sm font-medium text-gray-700 dark:text-gray-300 hover:border-forest-500 hover:text-forest-600 dark:hover:text-forest-400 hover:bg-forest-50 dark:hover:bg-forest-800/30 transition-colors"
          >
            <PlusIcon class="w-4 h-4" />
            {props.t("seller.products.newPlant.addVariant")}
          </button>
        </div>
      </Show>

      {/* Empty State */}
      <Show when={props.variants.length === 0}>
        <div class="text-center py-16 border-2 border-dashed border-cream-300 dark:border-forest-600 rounded-xl">
          <div class="w-16 h-16 mx-auto mb-4 rounded-full bg-forest-50 dark:bg-forest-800 flex items-center justify-center">
            <svg class="w-8 h-8 text-forest-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h4 class="text-base font-semibold text-gray-800 dark:text-gray-100 mb-2">
            {props.t("seller.products.newPlant.addFirstVariant") || "Add Your First Variant"}
          </h4>
          <p class="text-sm text-gray-500 dark:text-gray-400 mb-2 max-w-sm mx-auto">
            {props.t("seller.products.newPlant.variantHelpText") || "Variants are different versions of your plant (e.g., juvenile, mature, cutting). Each can have its own price, inventory, and images."}
          </p>
          <p class="text-xs text-red-600 dark:text-red-400 font-medium mb-6">
            {props.t("seller.products.newPlant.variantEmptyWarning")}
          </p>
          <button type="button" onClick={() => props.addVariant()} class="px-6 py-2.5 bg-forest-600 text-white rounded-lg text-sm font-medium hover:bg-forest-700 transition-colors">
            + {props.t("seller.products.newPlant.addVariant")}
          </button>
        </div>
      </Show>

      {/* Variant Cards */}
      <For each={visibleVariants()} keyed={(variant) => variant.id}>
        {(variant, visibleIndex) => <VariantCatalogRow catalog={props} variant={variant} visibleIndex={visibleIndex} />}
      </For>
    </div>
  );
}
