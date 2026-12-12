import { formatCampaignDate } from "~/lib/seller/campaign-dates";
import LinkButton from "~/components/ui/LinkButton";
import { type RouteDefinition } from "@solidjs/router";
import { createMemo, createSignal, For, Show } from "solid-js";
import { useI18n } from "~/i18n";
import { getSellerCampaigns } from "~/lib/api/endpoints/seller/campaigns.api";
import { refreshContentCaches } from "~/lib/seller/content-cache";
import { getShop } from "~/lib/context/shop-context";
import Button from "~/components/ui/Button";
import { Select } from "~/components/ui/Select";
import { ModerationStatusBadge } from "~/components/seller/forms/ModerationStatusBadge";
import {
  archiveCampaignAction,
  deleteCampaignAction,
} from "~/lib/api/endpoints/seller/campaigns.actions";
import { useAction } from "@solidjs/router";
import { ConfirmDialog } from "~/components/ui/ConfirmDialog";
import { toaster } from "~/components/ui/Toast";
import {
  isContentArchivable,
  isContentDeletable,
} from "~/lib/seller/content-form-validation";

export const route = {
  preload: () => {
    getSellerCampaigns({ page: 1, limit: 20 });
    getShop();
  },
} satisfies RouteDefinition;

const STATUS_FILTERS = ["", "DRAFT", "PENDING", "APPROVED", "REJECTED", "ARCHIVED"] as const;

function moderationLabel(t: (key: string) => string, status: string) {
  const key = status.toLowerCase() as "draft" | "pending" | "approved" | "rejected" | "archived";
  return t(`seller.campaigns.moderation.${key}`);
}

export default function SellerCampaignsPage() {
  const { t } = useI18n();
  const [page, setPage] = createSignal(1);
  const [statusFilter, setStatusFilter] = createSignal("");
  const [pendingAction, setPendingAction] = createSignal<{
    id: string;
    type: "archive" | "delete";
  } | null>(null);

  const campaigns = createMemo(
    () =>
      getSellerCampaigns({
        page: page(),
        limit: 20,
        moderationStatus: statusFilter() || undefined,
      }),
    { deferStream: true },
  );

  const shop = createMemo(() => getShop(), { deferStream: true });

  const archiveTrigger = useAction(archiveCampaignAction);
  const deleteTrigger = useAction(deleteCampaignAction);
  const [isMutating, setIsMutating] = createSignal(false);

  const meta = () => campaigns()?.meta;
  const totalPages = () => meta()?.pages ?? 1;

  const statusOptions = createMemo(() =>
    STATUS_FILTERS.map((value) => ({
      value,
      label: value ? moderationLabel(t, value) : t("seller.campaigns.filterAll"),
    })),
  );

  const handleLifecycleConfirm = async () => {
    const pending = pendingAction();
    if (!pending || isMutating()) return;
    setIsMutating(true);
    try {
      const result =
        pending.type === "archive"
          ? await archiveTrigger(pending.id)
          : await deleteTrigger(pending.id);
      if (result?.success) {
        await refreshContentCaches("campaign");
        if (page() > Math.max(1, totalPages())) setPage(Math.max(1, totalPages()));
        toaster.success(
          pending.type === "archive"
            ? t("seller.campaigns.archived")
            : t("seller.campaigns.deleted"),
        );
        setPendingAction(null);
      } else {
        toaster.error(result?.error?.message ?? t("common.error"));
      }
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("common.error"));
    } finally {
      setIsMutating(false);
    }
  };

  const handleStatusChange = (status: string) => {
    setStatusFilter(status);
    setPage(1);
  };

  return (
    <div class="p-6 space-y-6">
      <div class="flex items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-forest-800 dark:text-cream-50">
            {t("seller.campaigns.title")}
          </h1>
          <p class="text-sm text-gray-500">{t("seller.campaigns.subtitle")}</p>
        </div>
        <LinkButton href="/app/seller/campaigns/new">{t("seller.campaigns.create")}</LinkButton>
      </div>

      <div class="max-w-xs">
        <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          {t("seller.campaigns.filterStatus")}
        </label>
        <Select
          options={statusOptions()}
          value={statusFilter()}
          onChange={(e) => handleStatusChange(e.currentTarget.value)}
        />
      </div>

      <Show
        when={campaigns()?.data}
        fallback={<div class="h-40 bg-cream-200 dark:bg-forest-800 rounded-xl animate-pulse" />}
      >
        {(items) => (
          <Show
            when={items().length > 0}
            fallback={
              <div class="rounded-xl border border-dashed border-cream-300 dark:border-forest-600 p-8 text-center">
                <p class="text-gray-600 dark:text-gray-400 mb-4">{t("seller.campaigns.emptyList")}</p>
                <LinkButton href="/app/seller/campaigns/new">{t("seller.campaigns.create")}</LinkButton>
              </div>
            }
          >
            <div class="rounded-xl border border-cream-200 dark:border-forest-700 overflow-hidden">
              <table class="w-full text-sm">
                <thead class="bg-cream-50 dark:bg-forest-900/50 text-left">
                  <tr>
                    <th class="px-4 py-3">{t("seller.campaigns.table.title")}</th>
                    <th class="px-4 py-3">{t("seller.campaigns.table.status")}</th>
                    <th class="px-4 py-3">{t("seller.campaigns.table.dates")}</th>
                    <th class="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  <For each={items()}>
                    {(item) => (
                      <tr class="border-t border-cream-200 dark:border-forest-700">
                        <td class="px-4 py-3 font-medium">{item.title}</td>
                        <td class="px-4 py-3">
                          <ModerationStatusBadge
                            status={item.moderationStatus}
                            label={moderationLabel(t, item.moderationStatus)}
                          />
                        </td>
                        <td class="px-4 py-3 text-gray-500">
                          {formatCampaignDate(item.startDate)} –{" "}
                          {formatCampaignDate(item.endDate)}
                        </td>
                        <td class="px-4 py-3 text-right space-x-3">
                          <a
                            href={`/app/seller/campaigns/${item.id}`}
                            class="text-forest-600 hover:underline"
                          >
                            {t("seller.campaigns.edit")}
                          </a>
                          <Show when={item.moderationStatus === "APPROVED" && shop()?.slug}>
                            {(shopSlug) => (
                              <a
                                href={`/shops/${shopSlug()}/campaigns/${item.slug}`}
                                class="text-forest-600 hover:underline"
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                {t("seller.campaigns.viewOnStorefront")}
                              </a>
                            )}
                          </Show>
                          <Show when={isContentArchivable(item.moderationStatus)}>
                            <button
                              type="button"
                              class="text-gray-600 hover:underline"
                              disabled={isMutating()}
                              onClick={() => {
                                if (!isMutating()) setPendingAction({ id: item.id, type: "archive" });
                              }}
                            >
                              {t("seller.campaigns.archive")}
                            </button>
                          </Show>
                          <Show when={isContentDeletable(item.moderationStatus)}>
                            <button
                              type="button"
                              class="text-terracotta-600 hover:underline"
                              disabled={isMutating()}
                              onClick={() => {
                                if (!isMutating()) setPendingAction({ id: item.id, type: "delete" });
                              }}
                            >
                              {t("seller.campaigns.delete")}
                            </button>
                          </Show>
                        </td>
                      </tr>
                    )}
                  </For>
                </tbody>
              </table>
            </div>

            <Show when={totalPages() > 1}>
              <div class="flex items-center justify-center gap-3 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page() <= 1}
                  onClick={() => setPage(page() - 1)}
                >
                  {t("common.previous")}
                </Button>
                <span class="text-sm text-gray-500">
                  {page()} / {totalPages()}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page() >= totalPages()}
                  onClick={() => setPage(page() + 1)}
                >
                  {t("common.next")}
                </Button>
              </div>
            </Show>
          </Show>
        )}
      </Show>

      <Show when={pendingAction()}>
        {(pending) => (
          <ConfirmDialog
            isOpen={true}
            onClose={() => { if (!isMutating()) setPendingAction(null); }}
            onConfirm={handleLifecycleConfirm}
            closeOnConfirm={false}
            title={
              pending().type === "archive"
                ? t("seller.campaigns.confirmArchiveTitle")
                : t("seller.campaigns.confirmDeleteTitle")
            }
            description={
              pending().type === "archive"
                ? t("seller.campaigns.confirmArchiveDescription")
                : t("seller.campaigns.confirmDeleteDescription")
            }
            confirmLabel={
              pending().type === "archive"
                ? t("seller.campaigns.archive")
                : t("seller.campaigns.delete")
            }
            variant="danger"
            loading={isMutating()}
          />
        )}
      </Show>
    </div>
  );
}
