import { createMutationGate } from "~/lib/hooks/createMutationGate";
import { normalizeApiError } from "~/lib/api/normalize-api-error";
import { action, useAction, revalidate } from "@solidjs/router";
import {
  createSignal,
  createMemo,
  Show,
  Loading,
  For,
} from "solid-js";
import { createStore } from "solid-js";
import { useI18n } from "~/i18n";
import { getShippingRates, bulkUpdateShippingRates } from "~/lib/api/endpoints/seller/shipping-rates.api";
import { SafeErrorBoundary, InlineErrorFallback } from "~/components/errors";
import { toaster } from "~/components/ui/Toast";
import {
  MapPinIcon,
  MagnifyingGlassIcon,
  GlobeAltIcon,
  CheckCircleIcon,
  DollarSignIcon,
  SparklesIcon,
  SpinnerIcon,
} from "~/components/icons";
import { StatCard } from "./components/StatCard";
import { DivisionGroup } from "./components/DivisionGroup";
import { CurrencyInput } from "./components/CurrencyInput";
import { fieldControlClass } from "~/components/ui";

const updateShippingRatesAction = action(
  async (input: { rates: Array<{ districtId: string; cost: string; costPerKg?: string }>; successMessage?: string }) => {
    "use server";
    const { rates, successMessage } = input;
    try {
      await bulkUpdateShippingRates({ rates });
      revalidate(getShippingRates.keyFor());
      return { success: true, message: successMessage };
    } catch (error) {
      return {
        success: false,
        error: {
          message: normalizeApiError(error, "Failed to update shipping rates").message || "Failed to update shipping rates",
        },
      };
    }
  },
  "update-shipping-rates-action"
);

type PendingEntry = { cost?: string; costPerKg?: string };

const normalizeCost = (val: string | undefined): string => {
  if (val === undefined || val === "" || val.trim() === "") return "0";
  const num = parseFloat(val);
  if (isNaN(num) || num < 0) return "0";
  if (num > 999999.99) return "999999.99";
  return String(num);
};

const isEmptyOrZero = (val: string | undefined): boolean => {
  return val === undefined || val === "" || val.trim() === "" || parseFloat(val) === 0;
};

export default function ShippingRatesPage() {
  const { t } = useI18n();
  const ratesData = createMemo(() => getShippingRates(), { deferStream: true });
  const [searchQuery, setSearchQuery] = createSignal("");
  const [setAllCost, setSetAllCost] = createSignal("");
  const [setAllCostPerKg, setSetAllCostPerKg] = createSignal("");
  const [bulkCost, setBulkCost] = createSignal("");
  const [bulkCostPerKg, setBulkCostPerKg] = createSignal("");
  const [selectedIds, setSelectedIds] = createSignal<Set<string>>(new Set());
  const [pendingCosts, setPendingCosts] = createStore<Record<string, PendingEntry>>({});

  const updateRatesAction = useAction(updateShippingRatesAction);
  const { pending: saving, tryStart, finish } = createMutationGate<{ kind: "all" | "bulk" | "district"; ids: string[] }>();
  const isSaving = () => saving() !== null;
  const savingIds = createMemo(() => new Set(saving()?.ids ?? []));

  const allDistricts = createMemo(() => ratesData() || []);

  const groupedDistricts = createMemo(() => {
    const q = searchQuery().toLowerCase();
    const filtered = allDistricts().filter((item) => {
      if (!q) return true;
      const name = item.districtName.toLowerCase();
      const division = item.divisionName.toLowerCase();
      return name.includes(q) || division.includes(q);
    });

    const groups = new Map<string, typeof filtered>();
    for (const item of filtered) {
      const existing = groups.get(item.divisionName) || [];
      existing.push(item);
      groups.set(item.divisionName, existing);
    }

    return Array.from(groups.entries()).map(([divisionName, districts]) => ({
      divisionName,
      districts,
    }));
  });

  const stats = createMemo(() => {
    const total = allDistricts().length;
    let configured = 0;
    let freeCount = 0;
    let costSum = 0;
    for (const item of allDistricts()) {
      const costNum = parseFloat(item.cost);
      const costPerKgNum = parseFloat(item.costPerKg || "0");
      const hasCost = !isNaN(costNum) && costNum > 0;
      const hasCostPerKg = !isNaN(costPerKgNum) && costPerKgNum > 0;
      if (hasCost || hasCostPerKg) {
        configured++;
        if (hasCost) costSum += costNum;
      }
      if (!hasCost && !hasCostPerKg) freeCount++;
    }
    return { total, configured, freeCount, avg: configured > 0 ? Math.round(costSum / (configured > 0 ? allDistricts().filter((d) => parseFloat(d.cost) > 0).length : 1)) : 0 };
  });

  const runRatesUpdate = async (
    kind: "all" | "bulk" | "district",
    input: Parameters<typeof updateRatesAction>[0],
    onSuccess: () => void,
  ) => {
    if (isSaving() || input.rates.length === 0) return;
    if (!tryStart({ kind, ids: input.rates.map((rate) => rate.districtId) })) return;
    try {
      const result = await updateRatesAction(input);
      if (result?.success === true) {
        onSuccess();
        toaster.success(result.message || t("seller.shippingRates.ratesUpdated"));
      } else {
        toaster.error(result?.error?.message || t("seller.shippingRates.updateFailed"));
      }
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("seller.shippingRates.updateFailed"));
    } finally {
      finish();
    }
  };

  const getPending = (districtId: string): PendingEntry => {
    return pendingCosts[districtId] || {};
  };

  const handleSetAll = () => {
    if (isSaving()) return;
    const cost = setAllCost();
    const costPerKg = setAllCostPerKg();
    if (isEmptyOrZero(cost) && isEmptyOrZero(costPerKg)) return;
    const rates = allDistricts().map((item) => ({
      districtId: item.districtId,
      cost: normalizeCost(cost || item.cost),
      costPerKg: normalizeCost(costPerKg),
    }));
    return runRatesUpdate("all", { rates, successMessage: t("seller.shippingRates.allUpdated") }, () => {
      setSetAllCost("");
      setSetAllCostPerKg("");
      setPendingCosts((prev) => { for (const rate of rates) delete prev[rate.districtId]; });
    });
  };

  const handleBulkUpdate = () => {
    if (isSaving()) return;
    const cost = bulkCost();
    const costPerKg = bulkCostPerKg();
    if ((isEmptyOrZero(cost) && isEmptyOrZero(costPerKg)) || selectedIds().size === 0) return;
    const rates = Array.from(selectedIds()).map((id) => {
      const district = allDistricts().find((d) => d.districtId === id);
      return {
        districtId: id,
        cost: normalizeCost(isEmptyOrZero(cost) ? district?.cost || "0" : cost),
        costPerKg: normalizeCost(costPerKg),
      };
    });
    return runRatesUpdate("bulk", { rates, successMessage: t("seller.shippingRates.bulkUpdated", { count: rates.length }) }, () => {
      setSelectedIds(new Set<string>());
      setBulkCost("");
      setBulkCostPerKg("");
      setPendingCosts((prev) => { for (const rate of rates) delete prev[rate.districtId]; });
    });
  };

  const handleSave = (districtId: string) => {
    if (isSaving()) return;
    const pending = getPending(districtId);
    if (pending.cost === undefined && pending.costPerKg === undefined) return;
    const district = allDistricts().find((d) => d.districtId === districtId);
    const cost = pending.cost !== undefined ? normalizeCost(pending.cost) : normalizeCost(district?.cost);
    const costPerKg = pending.costPerKg !== undefined ? normalizeCost(pending.costPerKg) : normalizeCost(district?.costPerKg);
    return runRatesUpdate("district", {
      rates: [{ districtId, cost, costPerKg }],
      successMessage: t("seller.shippingRates.rateUpdated"),
    }, () => {
      setPendingCosts((prev) => { delete prev[districtId]; });
    });
  };

  const handleBlur = (districtId: string) => {
    if (isSaving()) return;
    const pending = getPending(districtId);
    if (pending.cost === undefined && pending.costPerKg === undefined) return;
    const district = allDistricts().find((d) => d.districtId === districtId);
    const normalizedPendingCost = normalizeCost(pending.cost);
    const normalizedPendingCostPerKg = normalizeCost(pending.costPerKg);
    const normalizedDistrictCost = normalizeCost(district?.cost);
    const normalizedDistrictCostPerKg = normalizeCost(district?.costPerKg);
    const costChanged = pending.cost !== undefined && normalizedPendingCost !== normalizedDistrictCost;
    const costPerKgChanged = pending.costPerKg !== undefined && normalizedPendingCostPerKg !== normalizedDistrictCostPerKg;
    if (!costChanged && !costPerKgChanged) {
      setPendingCosts((prev) => { delete prev[districtId]; });
      return;
    }
    handleSave(districtId);
  };

  const handleCostChange = (districtId: string, val: string) => {
    if (isSaving()) return;
    setPendingCosts((draft) => { draft[districtId] = { ...draft[districtId], cost: val }; });
  };

  const handleCostPerKgChange = (districtId: string, val: string) => {
    if (isSaving()) return;
    setPendingCosts((draft) => { draft[districtId] = { ...draft[districtId], costPerKg: val }; });
  };

  return (
    <SafeErrorBoundary
      fallback={(err, reset) => (
        <InlineErrorFallback error={err} reset={reset} label={t("seller.shippingRates.title")} />
      )}
    >
      <div class="min-h-screen bg-cream-50 dark:bg-forest-900 pb-24">
        <div class="mx-auto max-w-[1400px]">
          <div class="mb-8">
            <div class="flex items-center gap-3 mb-2">
              <div class="w-10 h-10 rounded-xl bg-terracotta-100 dark:bg-terracotta-900/40 flex items-center justify-center">
                <MapPinIcon class="w-5 h-5 text-terracotta-600 dark:text-terracotta-400" />
              </div>
              <div>
                <h1 class="text-2xl font-bold text-forest-800 dark:text-cream-50">
                  {t("seller.shippingRates.title")}
                </h1>
                <p class="text-sm text-gray-500 dark:text-gray-400">
                  {t("seller.shippingRates.subtitle")}
                </p>
              </div>
            </div>
          </div>

          <Loading fallback={
            <div class="space-y-4">
              <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <For each={Array.from({ length: 4 })} keyed={false}>
                  {() => (
                    <div class="h-20 bg-white dark:bg-forest-800 rounded-2xl animate-pulse" />
                  )}
                </For>
              </div>
              <div class="h-24 bg-white dark:bg-forest-800 rounded-2xl animate-pulse" />
              <div class="h-20 bg-white dark:bg-forest-800 rounded-2xl animate-pulse" />
              <div class="space-y-4">
                <For each={Array.from({ length: 3 })} keyed={false}>
                  {() => (
                    <div class="h-48 bg-white dark:bg-forest-800 rounded-2xl animate-pulse" />
                  )}
                </For>
              </div>
            </div>
          }>
            {(() => {
              const districts = ratesData();
              if (!districts) return null;

              return (
                <>
                  <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <StatCard icon={GlobeAltIcon} label={t("seller.shippingRates.totalDistricts")} value={stats().total} color="forest" />
                    <StatCard icon={CheckCircleIcon} label={t("seller.shippingRates.configured")} value={stats().configured} color="terracotta" />
                    <StatCard icon={SparklesIcon} label={t("seller.shippingRates.freeShipping")} value={stats().freeCount} color="cream" />
                    <StatCard icon={DollarSignIcon} label={t("seller.shippingRates.averageCost")} value={`৳${stats().avg}`} color="forest" />
                  </div>

                  <div class="bg-white dark:bg-forest-800 rounded-2xl border border-cream-200 dark:border-forest-700 p-5 mb-4 shadow-sm">
                    <div class="flex flex-col sm:flex-row items-start sm:items-end gap-3">
                      <div class="flex-1 min-w-0">
                        <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                          {t("seller.shippingRates.setAllLabel")}
                        </label>
                        <div class="flex gap-2">
                          <div class="flex-1">
                            <CurrencyInput
                              placeholder={t("seller.shippingRates.placeholder")}
                              value={setAllCost()}
                              disabled={isSaving()}
                              onInput={(e) => setSetAllCost(e.currentTarget.value)}
                            />
                          </div>
                          <div class="flex-1">
                            <CurrencyInput
                              placeholder={t("seller.shippingRates.costPerKg")}
                              value={setAllCostPerKg()}
                              disabled={isSaving()}
                              onInput={(e) => setSetAllCostPerKg(e.currentTarget.value)}
                            />
                          </div>
                          <button
                            onClick={handleSetAll}
                            disabled={isEmptyOrZero(setAllCost()) && isEmptyOrZero(setAllCostPerKg()) || isSaving()}
                            class="px-5 py-2.5 rounded-xl bg-terracotta-600 hover:bg-terracotta-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap"
                          >
                            {saving()?.kind === "all" ? (
                              <SpinnerIcon class="animate-spin h-4 w-4" />
                            ) : null}
                            {t("seller.shippingRates.applyAll")}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div class="bg-white dark:bg-forest-800 rounded-2xl border border-cream-200 dark:border-forest-700 p-4 mb-4 shadow-sm">
                    <div class="relative">
                      <MagnifyingGlassIcon class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500" />
                      <input
                        type="text"
                        placeholder={t("seller.shippingRates.searchPlaceholder")}
                        value={searchQuery()}
                        onInput={(e) => setSearchQuery(e.currentTarget.value)}
                        class={fieldControlClass({ size: "sm", class: "!pl-9" })}
                      />
                    </div>
                  </div>

                  <Show
                    when={groupedDistricts().length > 0}
                    fallback={
                      <div class="bg-white dark:bg-forest-800 rounded-2xl border border-cream-200 dark:border-forest-700 p-12 shadow-sm text-center">
                        <MapPinIcon class="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                        <p class="text-gray-500 dark:text-gray-400 font-medium">{t("seller.shippingRates.noResults")}</p>
                      </div>
                    }
                  >
                    <div class="space-y-4">
                      <For each={groupedDistricts()}>
                        {(group) => (
                          <DivisionGroup
                            divisionName={group.divisionName}
                            districts={group.districts}
                            pendingCosts={pendingCosts}
                            selectedIds={selectedIds}
                            isSaving={isSaving()}
                            savingIds={savingIds()}
                            onToggleSelect={(id) =>
                              setSelectedIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(id)) next.delete(id);
                                else next.add(id);
                                return next;
                              })
                            }
                            onCostChange={handleCostChange}
                            onCostPerKgChange={handleCostPerKgChange}
                            onSave={handleSave}
                            onBlur={handleBlur}
                          />
                        )}
                      </For>
                    </div>
                  </Show>

                  <Show when={selectedIds().size > 0}>
                    <div class="fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-forest-800/95 backdrop-blur-lg border-t border-cream-200 dark:border-forest-700 shadow-lg">
                      <div class="max-w-6xl mx-auto px-4 py-3">
                        <div class="flex items-center gap-3 flex-wrap">
                          <span class="text-sm font-semibold text-forest-800 dark:text-cream-50 whitespace-nowrap">
                            {selectedIds().size} {t("seller.shippingRates.selected")}
                          </span>
                          <div class="w-28">
                            <CurrencyInput
                              placeholder={t("seller.shippingRates.bulkPlaceholder")}
                              value={bulkCost()}
                              disabled={isSaving()}
                              onInput={(e) => setBulkCost(e.currentTarget.value)}
                            />
                          </div>
                          <div class="w-28">
                            <CurrencyInput
                              placeholder={t("seller.shippingRates.costPerKg")}
                              value={bulkCostPerKg()}
                              disabled={isSaving()}
                              onInput={(e) => setBulkCostPerKg(e.currentTarget.value)}
                            />
                          </div>
                          <button
                            onClick={handleBulkUpdate}
                            disabled={isEmptyOrZero(bulkCost()) && isEmptyOrZero(bulkCostPerKg()) || isSaving()}
                            class="px-5 py-2 rounded-lg bg-forest-600 hover:bg-forest-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors whitespace-nowrap flex items-center gap-2"
                          >
                            {saving()?.kind === "bulk" ? (
                              <SpinnerIcon class="animate-spin h-4 w-4" />
                            ) : null}
                            {t("seller.shippingRates.applySelected", { count: selectedIds().size })}
                          </button>
                          <button
                            disabled={isSaving()}
                            onClick={() => { if (!isSaving()) { setSelectedIds(new Set<string>()); setBulkCost(""); setBulkCostPerKg(""); } }}
                            class="px-4 py-2 rounded-lg border border-gray-300 dark:border-forest-600 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-forest-700 text-sm font-medium transition-colors whitespace-nowrap"
                          >
                            {t("seller.shippingRates.clear")}
                          </button>
                        </div>
                      </div>
                    </div>
                  </Show>
                </>
              );
            })()}
          </Loading>
        </div>
      </div>
    </SafeErrorBoundary>
  );
}
