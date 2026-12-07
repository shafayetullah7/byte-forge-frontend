import { createMemo, Show, type Accessor } from "solid-js";
import type { JSX } from "@solidjs/web";
import { TrashIcon, ClipboardDocumentIcon } from "~/components/icons";
import { Select } from "~/components/ui/Select";
import Input from "~/components/ui/Input";
import { labelFromOptions } from "~/lib/utils/select-options";
import { formatPrice } from "~/routes/(app)/plants/constants";
import { getVariantCompletionPercent, updateVariantById, selectBaseVariantById } from "~/lib/plants/variant-catalog";
import { VariantImageUpload } from "./VariantImageUpload";
import type { VariantCatalogFieldsProps, VariantStore } from "./VariantCatalogFields";

function CheckboxField(props: {
  id: string;
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (val: boolean) => void;
}) {
  return (
    <label for={props.id} class="flex items-center gap-2.5 cursor-pointer group">
      <div class="relative">
        <input
          type="checkbox"
          id={props.id}
          checked={props.checked}
          disabled={props.disabled}
          onChange={(e) => props.onChange((e.target as HTMLInputElement).checked)}
          class="sr-only peer"
        />
        <div class={`w-5 h-5 rounded border-2 border-cream-200 dark:border-forest-700 bg-white dark:bg-forest-900/30 peer-checked:bg-forest-600 peer-checked:border-forest-600 transition-colors flex items-center justify-center ${props.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
          <Show when={props.checked}>
            <svg class="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" />
            </svg>
          </Show>
        </div>
      </div>
      <span class="text-sm text-gray-700 dark:text-gray-300 group-hover:text-forest-700 dark:group-hover:text-cream-100 transition-colors">
        {props.label}
      </span>
    </label>
  );
}

function AttributeFieldset(props: {
  title: string;
  emoji: string;
  children: JSX.Element;
}) {
  return (
    <fieldset class="border border-cream-200 dark:border-forest-700 rounded-lg p-4">
      <legend class="text-sm font-medium text-gray-700 dark:text-gray-300 px-2">
        {props.emoji} {props.title}
      </legend>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-2">
        {props.children}
      </div>
    </fieldset>
  );
}

export function VariantCatalogRow(row: {
  catalog: VariantCatalogFieldsProps;
  variant: Accessor<VariantStore>;
  visibleIndex: Accessor<number>;
}) {
  const variant = () => row.variant();
  const visibleIndex = () => row.visibleIndex();
  const i = () => row.catalog.variantFilterId
    ? row.catalog.variants.findIndex((v) => v.id === variant().id)
    : visibleIndex();
  const isLastBase = () => variant().isBase && row.catalog.variants.filter(v => v.isBase).length === 1;

  const updateVariant = (update: (item: VariantStore) => VariantStore) => {
    const id = variant().id;
    row.catalog.setVariants(items => updateVariantById(items, id, update));
  };

  const selectBaseVariant = () => {
    const id = variant().id;
    row.catalog.setVariants(items => selectBaseVariantById(items, id));
  };

  const completionPercent = createMemo(() => getVariantCompletionPercent(variant()));

  return (
    <details class="variant-details border border-cream-200 dark:border-forest-700 rounded-xl overflow-hidden" open>
      <summary class="bg-cream-50 dark:bg-forest-900/20 px-4 py-3 flex items-center justify-between border-b border-cream-200 dark:border-forest-700 cursor-pointer hover:bg-cream-100 dark:hover:bg-forest-900/30 transition-colors [&::-webkit-details-marker]:hidden [&::marker]:hidden">
        <div class="flex items-center gap-3">
          <svg class="chevron-icon w-5 h-5 text-gray-400 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
          </svg>
          <span class="text-sm font-semibold text-gray-800 dark:text-gray-100">
            {row.catalog.t("seller.products.newPlant.variantTitle")} #{i() + 1}
          </span>
          <Show when={variant().isBase}>
            <span class="text-xs px-2 py-0.5 rounded-full bg-forest-100 text-forest-700 dark:bg-forest-700 dark:text-forest-200 font-medium">
              {row.catalog.t("seller.products.newPlant.baseBadge")}
            </span>
          </Show>
        </div>

        <div class="flex items-center gap-4">
          {/* Summary Bar */}
          <div class="hidden sm:flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
            <span class="font-medium text-forest-700 dark:text-forest-300">
              {typeof variant().price === 'number' ? formatPrice(variant().price as number) : (variant().price || '—')}
            </span>
            <span>📦 {variant().trackInventory
              ? (typeof variant().inventoryCount === "number" ? variant().inventoryCount : "0")
              : row.catalog.t("seller.products.newPlant.stockUntrackedSummary")}</span>
            <span>📸 {variant().mediaIds.length}</span>
            <span>🌱 {variant().growthStage
              ? labelFromOptions(row.catalog.growthStageOptions, variant().growthStage)
              : '—'}</span>
          </div>

          {/* Completion Progress */}
          <Show when={completionPercent() > 0 && completionPercent() < 100}>
            <div class="hidden md:flex items-center gap-2">
              <div class="w-16 bg-gray-200 dark:bg-gray-700 rounded-full h-1">
                <div
                  class="bg-forest-500 h-1 rounded-full transition-all"
                  style={{ width: `${completionPercent()}%` }}
                />
              </div>
              <span class="text-xs text-gray-500">{completionPercent()}%</span>
            </div>
          </Show>

          {/* Low Stock Warning */}
          <Show when={variant().trackInventory && typeof variant().inventoryCount === 'number' && typeof variant().lowStockThreshold === 'number' && (variant().inventoryCount as number) <= (variant().lowStockThreshold as number) && (variant().inventoryCount as number) > 0}>
            <span class="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 font-medium">
              {row.catalog.t("seller.products.newPlant.lowStockBadge")}
            </span>
          </Show>

          {/* Actions */}
          <div class="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); const index = i(); if (index >= 0) row.catalog.duplicateVariant(index); }}
              class="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-forest-700 text-gray-400 hover:text-forest-600 dark:hover:text-forest-400 transition-colors"
              title={row.catalog.t("seller.products.newPlant.duplicateVariant") || "Duplicate variant"}
            >
              <ClipboardDocumentIcon class="w-4 h-4" />
            </button>
            <Show when={row.catalog.variants.length > 1}>
              <button
                type="button"
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); const index = i(); if (index >= 0) row.catalog.removeVariant(index); }}
                class="p-1.5 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
              >
                <TrashIcon class="w-4 h-4" />
              </button>
            </Show>
          </div>
        </div>
      </summary>

      {/* Content */}
      <div class="p-4 space-y-4">
        {/* Pricing row */}
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <Input
            type="number"
            id={`variant-${i()}-price`}
            label={row.catalog.t("seller.products.newPlant.priceLabel")}
            required
            placeholder={row.catalog.t("seller.products.newPlant.pricePlaceholder")}
            value={variant().price}
            onInput={(e) => {
              const v = e.currentTarget.value;
              updateVariant(item => ({ ...item, price: v === "" ? "" : parseFloat(v) }));
            }}
            error={row.catalog.errors[`variants.${i()}.price`]}
            min={0}
          />
          <Show when={variant().trackInventory || row.catalog.stockFieldsDisabled}>
            <Input
              type="number"
              id={`variant-${i()}-inventory`}
              label={row.catalog.stockFieldsDisabled
                ? row.catalog.t("seller.products.newPlant.inventoryCountLabel")
                : row.catalog.t("seller.products.newPlant.initialStockLabel")}
              placeholder={row.catalog.stockFieldsDisabled
                ? row.catalog.t("seller.products.newPlant.inventoryCountPlaceholder")
                : row.catalog.t("seller.products.newPlant.initialStockPlaceholder")}
              value={variant().inventoryCount}
              onInput={(e) => {
                const v = e.currentTarget.value;
                updateVariant(item => ({ ...item, inventoryCount: v === "" ? "" : parseInt(v, 10) }));
              }}
              min={0}
              step={1}
              disabled={row.catalog.stockFieldsDisabled}
            />
          </Show>
        </div>

        <Show when={!row.catalog.stockFieldsDisabled && variant().trackInventory}>
          <p class="text-xs text-gray-500 dark:text-gray-400 -mt-1">
            {row.catalog.t("seller.products.newPlant.initialStockHint")}
          </p>
        </Show>

        <Show when={row.catalog.stockFieldsDisabled && row.catalog.inventoryLinkHref}>
          {(inventoryHref) => (
            <p class="text-sm text-gray-600 dark:text-gray-400">
              {row.catalog.t("seller.products.plantSection.manageStockOnInventory")}{" "}
              <a href={inventoryHref()} class="text-forest-600 dark:text-forest-400 underline font-medium">
                {row.catalog.t("seller.products.plantSection.inventoryPage")}
              </a>.
            </p>
          )}
        </Show>

        {/* Variant Title (Bilingual) */}
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            id={`variant-${i()}-title-en`}
            label={row.catalog.t("seller.products.newPlant.variantTitleEnLabel")}
            placeholder={row.catalog.t("seller.products.newPlant.variantTitlePlaceholder")}
            value={variant().translations.en.title}
            onInput={(e) => updateVariant(item => ({ ...item, translations: { ...item.translations, en: { title: e.currentTarget.value } } }))}
          />
          <Input
            id={`variant-${i()}-title-bn`}
            label={row.catalog.t("seller.products.newPlant.variantTitleBnLabel")}
            placeholder={row.catalog.t("seller.products.newPlant.variantTitlePlaceholderBn")}
            value={variant().translations.bn.title}
            onInput={(e) => updateVariant(item => ({ ...item, translations: { ...item.translations, bn: { title: e.currentTarget.value } } }))}
          />
        </div>

        {/* SKU */}
        <Input
          id={`variant-${i()}-sku`}
          label={row.catalog.t("seller.products.newPlant.skuLabel")}
          placeholder={row.catalog.t("seller.products.newPlant.skuPlaceholder")}
          value={variant().sku}
          onInput={(e) => updateVariant(item => ({ ...item, sku: e.currentTarget.value }))}
        />

        {/* Variant images */}
        <VariantImageUpload variantId={variant().id} mediaIds={variant().mediaIds} mediaUrls={variant().mediaUrls} setVariants={row.catalog.setVariants} t={row.catalog.t} />

        {/* Checkboxes */}
        <div class="flex flex-wrap gap-6">
          <CheckboxField
            id={`variant-${i()}-track`}
            label={row.catalog.t("seller.products.newPlant.trackInventoryLabel")}
            checked={variant().trackInventory}
            disabled={row.catalog.stockFieldsDisabled}
            onChange={(v) => updateVariant(item => ({
              ...item,
              trackInventory: v,
              ...(v ? {} : { inventoryCount: "", lowStockThreshold: "" }),
            }))}
          />
          <label for={`variant-${i()}-base`} class="flex items-center gap-2.5 cursor-pointer group">
            <div class="relative">
              <input
                type="radio"
                name="baseVariant"
                id={`variant-${i()}-base`}
                checked={variant().isBase}
                onChange={selectBaseVariant}
                class="sr-only peer"
              />
              <div class="w-5 h-5 rounded-full border-2 border-cream-200 dark:border-forest-700 bg-white dark:bg-forest-900/30 peer-checked:bg-forest-600 peer-checked:border-forest-600 transition-colors flex items-center justify-center">
                <Show when={variant().isBase}>
                  <div class="w-2 h-2 rounded-full bg-white" />
                </Show>
              </div>
            </div>
            <span class="text-sm text-gray-700 dark:text-gray-300 group-hover:text-forest-700 dark:group-hover:text-cream-100 transition-colors">
              {row.catalog.t("seller.products.newPlant.isBaseLabel")}
            </span>
          </label>
          <Show when={isLastBase()}>
            <span class="text-xs text-gray-400 dark:text-gray-500 self-center">
              ({row.catalog.t("seller.products.newPlant.atLeastOneBase") || "At least one base required"})
            </span>
          </Show>
          <CheckboxField
            id={`variant-${i()}-active`}
            label={row.catalog.t("seller.products.newPlant.isActiveLabel")}
            checked={variant().isActive}
            onChange={(v) => updateVariant(item => ({ ...item, isActive: v }))}
          />
        </div>

        {/* Low stock threshold */}
        <Show when={variant().trackInventory && !row.catalog.stockFieldsDisabled}>
          <Input
            type="number"
            id={`variant-${i()}-low-stock`}
            label={row.catalog.t("seller.products.newPlant.lowStockThresholdLabel")}
            placeholder={row.catalog.t("seller.products.newPlant.lowStockThresholdPlaceholder")}
            value={variant().lowStockThreshold}
            onInput={(e) => {
              const v = e.currentTarget.value;
              updateVariant(item => ({ ...item, lowStockThreshold: v === "" ? "" : parseInt(v, 10) }));
            }}
            min={0}
          />
        </Show>

        {/* Plant Attributes - Grouped */}
        <div class="space-y-4">
            <h5 class="text-sm font-medium text-gray-700 dark:text-gray-300">
            {row.catalog.t("seller.products.newPlant.plantAttributes")}
          </h5>

          {/* Morphology */}
          <AttributeFieldset title={row.catalog.t("seller.products.newPlant.morphology")} emoji="🌱">
            <Select
              label={row.catalog.t("seller.products.newPlant.growthStageLabel")}
              options={row.catalog.growthStageOptions}
              value={variant().growthStage}
              onChange={(e) => updateVariant(item => ({ ...item, growthStage: e.currentTarget.value }))}
              placeholder={row.catalog.t("seller.products.newPlant.growthStagePlaceholder")}
            />
            <Select
              label={row.catalog.t("seller.products.newPlant.plantFormLabel")}
              options={row.catalog.plantFormOptions}
              value={variant().plantForm}
              onChange={(e) => updateVariant(item => ({ ...item, plantForm: e.currentTarget.value }))}
              placeholder={row.catalog.t("seller.products.newPlant.plantFormPlaceholder")}
            />
            <Select
              label={row.catalog.t("seller.products.newPlant.variegationLabel")}
              options={row.catalog.variegationOptions}
              value={variant().variegation}
              onChange={(e) => updateVariant(item => ({ ...item, variegation: e.currentTarget.value }))}
              placeholder={row.catalog.t("seller.products.newPlant.variegationPlaceholder")}
            />
            <Select
              label={row.catalog.t("seller.products.newPlant.leafDensityLabel")}
              options={row.catalog.leafDensityOptions}
              value={variant().leafDensity}
              onChange={(e) => updateVariant(item => ({ ...item, leafDensity: e.currentTarget.value }))}
              placeholder={row.catalog.t("seller.products.newPlant.leafDensityPlaceholder")}
            />
            <Input
              type="number"
              id={`variant-${i()}-stem-count`}
              label={row.catalog.t("seller.products.newPlant.stemCountLabel")}
              placeholder={row.catalog.t("seller.products.newPlant.stemCountPlaceholder")}
              value={variant().stemCount}
              onInput={(e) => {
                const v = e.currentTarget.value;
                updateVariant(item => ({ ...item, stemCount: v === "" ? "" : parseInt(v) }));
              }}
              min={1}
            />
          </AttributeFieldset>

            {/* Dimensions */}
            <AttributeFieldset title={row.catalog.t("seller.products.newPlant.currentDimensions")} emoji="📏">
            <Input
              id={`variant-${i()}-current-height`}
              label={row.catalog.t("seller.products.newPlant.currentHeightLabel")}
              placeholder={row.catalog.t("seller.products.newPlant.currentHeightPlaceholder")}
              value={variant().currentHeight}
              onInput={(e) => updateVariant(item => ({ ...item, currentHeight: e.currentTarget.value }))}
            />
            <Input
              id={`variant-${i()}-current-spread`}
              label={row.catalog.t("seller.products.newPlant.currentSpreadLabel")}
              placeholder={row.catalog.t("seller.products.newPlant.currentSpreadPlaceholder")}
              value={variant().currentSpread}
              onInput={(e) => updateVariant(item => ({ ...item, currentSpread: e.currentTarget.value }))}
            />
          </AttributeFieldset>

            {/* Container & Propagation */}
            <AttributeFieldset title={row.catalog.t("seller.products.newPlant.containerAndPropagation")} emoji="🪴">
            <Select
              label={row.catalog.t("seller.products.newPlant.propagationTypeLabel")}
              options={row.catalog.propagationTypeOptions}
              value={variant().propagationType}
              onChange={(e) => updateVariant(item => ({ ...item, propagationType: e.currentTarget.value }))}
              placeholder={row.catalog.t("seller.products.newPlant.propagationTypePlaceholder")}
            />
            <Select
              label={row.catalog.t("seller.products.newPlant.containerTypeLabel")}
              options={row.catalog.containerTypeOptions}
              value={variant().containerType}
              onChange={(e) => updateVariant(item => ({ ...item, containerType: e.currentTarget.value }))}
              placeholder={row.catalog.t("seller.products.newPlant.containerTypePlaceholder")}
            />
            <Input
              id={`variant-${i()}-container-size`}
              label={row.catalog.t("seller.products.newPlant.containerSizeLabel")}
              placeholder={row.catalog.t("seller.products.newPlant.containerSizePlaceholder")}
              value={variant().containerSize}
              onInput={(e) => updateVariant(item => ({ ...item, containerSize: e.currentTarget.value }))}
            />
            <Input
              id={`variant-${i()}-bundle`}
              label={row.catalog.t("seller.products.newPlant.bundleTypeLabel")}
              placeholder={row.catalog.t("seller.products.newPlant.bundleTypePlaceholder")}
              value={variant().bundleType}
              onInput={(e) => updateVariant(item => ({ ...item, bundleType: e.currentTarget.value }))}
            />
          </AttributeFieldset>
        </div>
      </div>
    </details>
  );
}
