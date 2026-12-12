import { draftTranslations } from "~/lib/seller/content-contract";
import { campaignDateInput, campaignEndValue, campaignStartValue } from "~/lib/seller/campaign-dates";
import { refreshContentCaches } from "~/lib/seller/content-cache";
import { createMutationGate } from "~/lib/hooks/createMutationGate";
import { createSignal, Show, createEffect, createMemo } from "solid-js";
import { useNavigate, useParams, useAction, type RouteDefinition } from "@solidjs/router";
import { useI18n } from "~/i18n";
import Input from "~/components/ui/Input";
import Textarea from "~/components/ui/Textarea";
import Button from "~/components/ui/Button";
import LinkButton from "~/components/ui/LinkButton";
import Card from "~/components/ui/Card";
import { Select } from "~/components/ui/Select";
import { ImageUpload } from "~/components/ui/ImageUpload";
import { ConfirmDialog } from "~/components/ui/ConfirmDialog";
import { toaster } from "~/components/ui/Toast";
import { FieldGroup } from "~/components/ui/FieldGroup";
import { BilingualSectionIntro } from "~/components/seller/forms/BilingualSectionIntro";
import { BilingualLocaleColumn } from "~/components/seller/forms/BilingualLocaleColumn";
import { ContentModerationBanner } from "~/components/seller/forms/ContentModerationBanner";
import { CampaignProductPicker } from "~/components/seller/forms/CampaignProductPicker";
import { getSellerCampaign } from "~/lib/api/endpoints/seller/campaigns.api";
import { getProducts } from "~/lib/api/endpoints/seller/products.api";

/** Backend page-size cap for seller product lists. */
const PRODUCT_PAGE_SIZE = 100;
/** Safety bound: 2,000 products. */
const MAX_PRODUCT_PAGES = 20;
import {
  archiveCampaignAction,
  createCampaignAction,
  deleteCampaignAction,
  submitCampaignAction,
  updateCampaignAction,
} from "~/lib/api/endpoints/seller/campaigns.actions";
import type { SellerCampaignTranslations } from "~/lib/api/types/seller/campaigns.types";
import { useImageUpload } from "~/lib/hooks/useImageUpload";
import { getShop } from "~/lib/context/shop-context";
import {
  campaignLocaleComplete,
  isCampaignSubmitReady,
  isContentArchivable,
  isContentDeletable,
  isContentEditable,
  isContentSubmittable,
  validateCampaignDraft,
  validateCampaignSubmit,
  type ValidationMessages,
} from "~/lib/seller/content-form-validation";

export const route = {
  preload: ({ params }) => (params.id === "new" ? null : getSellerCampaign(params.id as string)),
} satisfies RouteDefinition;

const CAMPAIGN_TYPES = [
  "DISCOUNT",
  "BUNDLE",
  "FLASH_SALE",
  "SEASONAL",
  "FREE_SHIPPING",
] as const;

const emptyTranslations = (): SellerCampaignTranslations => ({
  en: { title: "", description: "" },
  bn: { title: "", description: "" },
});

export default function SellerCampaignEditorPage() {
  const { t } = useI18n();
  const params = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = () => params.id === "new";

  const campaignQuery = createMemo(
    () => (isNew() ? Promise.resolve(null) : getSellerCampaign(params.id)),
    { deferStream: true },
  );

  // Every active product, not just the first page: the picker searches and
  // shows selections on the client, so a product beyond page 1 must be listed.
  const productsQuery = createMemo(
    async () => {
      const first = await getProducts({ status: "ACTIVE", limit: PRODUCT_PAGE_SIZE, page: 1 });
      const pages = Math.min(first.meta?.pages ?? 1, MAX_PRODUCT_PAGES);
      if (pages <= 1) return first;
      const rest = await Promise.all(
        Array.from({ length: pages - 1 }, (_, i) => getProducts({ status: "ACTIVE", limit: PRODUCT_PAGE_SIZE, page: i + 2 })),
      );
      return { ...first, data: [...first.data, ...rest.flatMap((page) => page.data)] };
    },
    { deferStream: true },
  );

  const [type, setType] = createSignal("DISCOUNT");
  const [discountPercent, setDiscountPercent] = createSignal("");
  const [startDate, setStartDate] = createSignal("");
  const [endDate, setEndDate] = createSignal("");
  const [productIds, setProductIds] = createSignal<string[]>([]);
  const [translations, setTranslations] = createSignal<SellerCampaignTranslations>(emptyTranslations());
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [bannerId, setBannerId] = createSignal<string | null>(null);
  const [pendingAction, setPendingAction] = createSignal<"archive" | "delete" | null>(null);

  const shopQuery = createMemo(() => getShop(), { deferStream: true });

  const bannerUpload = useImageUpload({
    folder: "campaigns",
    deleteReplacedMedia: false,
    deleteFromServer: false,
    onSuccess: (id) => setBannerId(id),
    onClear: () => setBannerId(null),
  });

  createEffect(() => campaignQuery()?.data, (data) => {
    if (!data) return;
    setType(data.type);
    setDiscountPercent(data.discountPercent != null ? String(data.discountPercent) : "");
    setStartDate(campaignDateInput(data.startDate));
    setEndDate(campaignDateInput(data.endDate));
    setTranslations(data.translations);
    setProductIds(data.productIds ?? []);
    if (data.banner) {
      setBannerId(data.banner.id);
      bannerUpload.seed(data.banner.id, data.banner.url);
    } else {
      bannerUpload.clear();
    }
  });

  const createTrigger = useAction(createCampaignAction);
  const updateTrigger = useAction(updateCampaignAction);
  const submitTrigger = useAction(submitCampaignAction);
  const archiveTrigger = useAction(archiveCampaignAction);
  const deleteTrigger = useAction(deleteCampaignAction);
  const { pending: mutation, tryStart, finish } = createMutationGate<"save" | "submit" | "archive" | "delete">();
  const busy = () => mutation() !== null;

  const runMutation = async (
    kind: "save" | "submit" | "archive" | "delete",
    execute: () => Promise<void>,
  ) => {
    if (busy()) return;
    if (!tryStart(kind)) return;
    try {
      await execute();
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("common.error"));
    } finally {
      finish();
    }
  };

  const moderationStatus = () => campaignQuery()?.data?.moderationStatus;
  const editable = () => {
    const status = moderationStatus();
    return isNew() || (status != null && isContentEditable(status));
  };
  const canSubmit = () => {
    const status = moderationStatus();
    return (status != null && isContentSubmittable(status));
  };
  const canArchive = () => {
    const status = moderationStatus();
    return (status != null && isContentArchivable(status));
  };
  const canDelete = () => {
    const status = moderationStatus();
    return (status != null && isContentDeletable(status));
  };
  const mediaPending = () => bannerUpload.isUploading() || bannerUpload.isDeleting();
  const fieldsDisabled = () => !editable() || busy() || mediaPending();
  const storefrontUrl = () => {
    const shop = shopQuery();
    const data = campaignQuery()?.data;
    if (!shop?.slug || !data?.slug || data.moderationStatus !== "APPROVED") return null;
    return `/shops/${shop.slug}/campaigns/${data.slug}`;
  };

  const validationMessages = (): ValidationMessages => ({
    enTitleRequired: t("seller.campaigns.validation.enTitleRequired"),
    bnTitleRequired: t("seller.campaigns.validation.bnTitleRequired"),
    startDateRequired: t("seller.campaigns.validation.startDateRequired"),
    endDateRequired: t("seller.campaigns.validation.endDateRequired"),
    endAfterStart: t("seller.campaigns.validation.endAfterStart"),
  });

  const formState = () => ({
    translations: translations(),
    startDate: startDate(),
    endDate: endDate(),
  });

  const typeOptions = () =>
    CAMPAIGN_TYPES.map((value) => ({
      value,
      label: t(`seller.campaigns.types.${value}`),
    }));

  const TYPE_DESC_KEYS: Record<string, string> = {
    DISCOUNT: "seller.campaigns.types.DISCOUNT_DESC",
    BUNDLE: "seller.campaigns.types.BUNDLE_DESC",
    FLASH_SALE: "seller.campaigns.types.FLASH_SALE_DESC",
    SEASONAL: "seller.campaigns.types.SEASONAL_DESC",
    FREE_SHIPPING: "seller.campaigns.types.FREE_SHIPPING_DESC",
  };

  const typeHint = () => {
    const descKey = TYPE_DESC_KEYS[type()];
    return `${t("seller.campaigns.fields.typeHint")} ${descKey ? t(descKey) : ""}`.trim();
  };

  const updateTranslation = (
    locale: "en" | "bn",
    field: "title" | "description",
    value: string,
  ) => {
    setTranslations((prev) => ({
      ...prev,
      [locale]: { ...prev[locale], [field]: value },
    }));
  };

  const buildPayload = () => ({
    type: type(),
    bannerId: bannerId(),
    discountPercent: type() === "DISCOUNT" && discountPercent() ? Number(discountPercent()) : null,
    startDate: campaignStartValue(startDate(), campaignQuery()?.data.startDate),
    endDate: campaignEndValue(endDate(), campaignQuery()?.data.endDate),
    productIds: productIds(),
    translations: draftTranslations(translations()),
  });

  const handleSave = () => {
    if (busy() || mediaPending() || !editable()) return;
    const draftErrors = validateCampaignDraft(formState(), validationMessages());
    setErrors(draftErrors);
    if (Object.keys(draftErrors).length > 0) return;

    const payload = buildPayload();
    const creating = isNew();
    const id = params.id;
    return runMutation("save", async () => {
      const result = creating
        ? await createTrigger(payload)
        : await updateTrigger({ id, payload });
      if (result?.success) {
        await refreshContentCaches("campaign");
        toaster.success(t("seller.campaigns.saved"));
        if (creating && result.id) navigate(`/app/seller/campaigns/${result.id}`);
      } else {
        toaster.error(result?.error?.message ?? t("common.error"));
      }
    });
  };

  const handleSubmit = () => {
    if (busy() || mediaPending() || isNew() || !canSubmit()) return;
    const submitErrors = validateCampaignSubmit(formState(), validationMessages());
    setErrors(submitErrors);
    if (Object.keys(submitErrors).length > 0) {
      toaster.error(t("seller.campaigns.submitRequirements"));
      return;
    }

    const id = params.id;
    const payload = buildPayload();
    return runMutation("submit", async () => {
      const saveResult = await updateTrigger({ id, payload });
      if (!saveResult?.success) {
        toaster.error(saveResult?.error?.message ?? t("common.error"));
        return;
      }

      const result = await submitTrigger(id);
      await refreshContentCaches("campaign");
      if (result?.success) toaster.success(t("seller.campaigns.submitted"));
      else toaster.error(result?.error?.message ?? t("common.error"));
    });
  };

  const handleLifecycleConfirm = () => {
    const action = pendingAction();
    if (busy() || mediaPending() || !action || isNew()) return;
    if (action === "archive" ? !canArchive() : !canDelete()) {
      setPendingAction(null);
      return;
    }
    const id = params.id;
    return runMutation(action, async () => {
      const result = action === "archive"
        ? await archiveTrigger(id)
        : await deleteTrigger(id);
      if (result?.success) {
        await refreshContentCaches("campaign");
        toaster.success(action === "archive" ? t("seller.campaigns.archived") : t("seller.campaigns.deleted"));
        setPendingAction(null);
        if (action === "delete") navigate("/app/seller/campaigns");
      } else {
        toaster.error(result?.error?.message ?? t("common.error"));
      }
    });
  };

  const submitReady = createMemo(() => isCampaignSubmitReady(formState()));

  const moderationLabels = () => ({
    draft: t("seller.campaigns.moderation.draft"),
    pending: t("seller.campaigns.moderation.pending"),
    approved: t("seller.campaigns.moderation.approved"),
    rejected: t("seller.campaigns.moderation.rejected"),
    archived: t("seller.campaigns.moderation.archived"),
    draftHint: t("seller.campaigns.moderation.draftHint"),
    pendingHint: t("seller.campaigns.moderation.pendingHint"),
    approvedHint: t("seller.campaigns.moderation.approvedHint"),
    archivedHint: t("seller.campaigns.moderation.archivedHint"),
    rejectedHint: t("seller.campaigns.moderation.rejectedHint"),
  });

  return (
    <div class="p-6 max-w-4xl space-y-6">
      <div class="space-y-2">
        <h1 class="text-2xl font-bold text-forest-800 dark:text-cream-50">
          {isNew() ? t("seller.campaigns.create") : t("seller.campaigns.editTitle")}
        </h1>
        <p class="text-sm text-gray-600 dark:text-gray-400">{t("seller.campaigns.pageDescription")}</p>
        <Show when={!isNew() && campaignQuery()?.data}>
          {(data) => (
            <ContentModerationBanner
              moderationStatus={data().moderationStatus}
              rejectedReason={data().rejectedReason}
              moderationLabels={moderationLabels()}
            />
          )}
        </Show>
      </div>

      <BilingualSectionIntro
        title={t("seller.campaigns.bilingual.introTitle")}
        description={t("seller.campaigns.bilingual.introDescription")}
      />

      <Card
        title={t("seller.campaigns.sections.customerContent.title")}
        description={t("seller.campaigns.sections.customerContent.description")}
      >
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <BilingualLocaleColumn
            locale="en"
            title={t("seller.shop.englishLabel")}
            subtitle={t("seller.shop.englishColumnHeader")}
            isComplete={campaignLocaleComplete("en", translations())}
          >
            <FieldGroup
              label={t("seller.campaigns.fields.title")}
              requirement="required"
              hint={t("seller.campaigns.fields.titleHint")}
              error={errors()["en.title"]}
            >
              <Input
                value={translations().en.title}
                placeholder={t("seller.campaigns.fields.titlePlaceholder")}
                onInput={(e) => updateTranslation("en", "title", e.currentTarget.value)}
                error={errors()["en.title"]}
                disabled={fieldsDisabled()}
              />
            </FieldGroup>
            <FieldGroup
              label={t("seller.campaigns.fields.description")}
              requirement="optional"
              hint={t("seller.campaigns.fields.descriptionHint")}
            >
              <Textarea
                value={translations().en.description ?? ""}
                placeholder={t("seller.campaigns.fields.descriptionPlaceholder")}
                onInput={(e) => updateTranslation("en", "description", e.currentTarget.value)}
                rows={4}
                disabled={fieldsDisabled()}
              />
            </FieldGroup>
          </BilingualLocaleColumn>

          <BilingualLocaleColumn
            locale="bn"
            title={t("seller.shop.bengaliLabel")}
            subtitle={t("seller.shop.bengaliColumnHeader")}
            isComplete={campaignLocaleComplete("bn", translations())}
          >
            <FieldGroup
              label={t("seller.campaigns.fields.title")}
              requirement="requiredForReview"
              hint={t("seller.campaigns.fields.titleHint")}
              error={errors()["bn.title"]}
            >
              <Input
                value={translations().bn.title}
                placeholder={t("seller.campaigns.fields.titlePlaceholderBn")}
                onInput={(e) => updateTranslation("bn", "title", e.currentTarget.value)}
                error={errors()["bn.title"]}
                dir="auto"
                disabled={fieldsDisabled()}
              />
            </FieldGroup>
            <FieldGroup
              label={t("seller.campaigns.fields.description")}
              requirement="optional"
              hint={t("seller.campaigns.fields.descriptionHint")}
            >
              <Textarea
                value={translations().bn.description ?? ""}
                placeholder={t("seller.campaigns.fields.descriptionPlaceholderBn")}
                onInput={(e) => updateTranslation("bn", "description", e.currentTarget.value)}
                rows={4}
                dir="auto"
                disabled={fieldsDisabled()}
              />
            </FieldGroup>
          </BilingualLocaleColumn>
        </div>
      </Card>

      <Card
        title={t("seller.campaigns.sections.settings.title")}
        description={t("seller.campaigns.sections.settings.description")}
      >
        <div class="space-y-6">
          <FieldGroup label={t("seller.campaigns.fields.type")} requirement="required" hint={typeHint()}>
            <Select
              options={typeOptions()}
              value={type()}
              onChange={(e) => setType(e.currentTarget.value)}
              disabled={fieldsDisabled()}
            />
          </FieldGroup>

          <Show when={type() === "DISCOUNT"}>
            <FieldGroup
              label={t("seller.campaigns.fields.discount")}
              requirement="optional"
              hint={t("seller.campaigns.fields.discountHint")}
            >
              <Input
                type="number"
                min={0}
                max={100}
                value={discountPercent()}
                onInput={(e) => setDiscountPercent(e.currentTarget.value)}
                disabled={fieldsDisabled()}
              />
            </FieldGroup>
          </Show>

          <div class="grid sm:grid-cols-2 gap-4">
            <FieldGroup
              label={t("seller.campaigns.fields.startDate")}
              requirement="required"
              hint={t("seller.campaigns.fields.startDateHint")}
              error={errors().startDate}
            >
              <Input
                type="date"
                value={startDate()}
                onInput={(e) => setStartDate(e.currentTarget.value)}
                error={errors().startDate}
                disabled={fieldsDisabled()}
              />
            </FieldGroup>
            <FieldGroup
              label={t("seller.campaigns.fields.endDate")}
              requirement="required"
              hint={t("seller.campaigns.fields.endDateHint")}
              error={errors().endDate}
            >
              <Input
                type="date"
                value={endDate()}
                onInput={(e) => setEndDate(e.currentTarget.value)}
                error={errors().endDate}
                disabled={fieldsDisabled()}
              />
            </FieldGroup>
          </div>

          <FieldGroup
            label={t("seller.campaigns.fields.banner")}
            requirement="optional"
            hint={t("seller.campaigns.fields.bannerHint")}
          >
            <ImageUpload
              preview={bannerUpload.preview()}
              isUploading={bannerUpload.isUploading()}
              isDeleting={bannerUpload.isDeleting()}
              onFileSelect={bannerUpload.upload}
              onDelete={bannerUpload.deleteMedia}
              label={t("seller.campaigns.fields.banner")}
              disabled={fieldsDisabled()}
            />
          </FieldGroup>

          <Show when={productsQuery()?.data}>
            <CampaignProductPicker
              products={productsQuery()?.data ?? []}
              selectedIds={productIds()}
              onChange={setProductIds}
              label={t("seller.campaigns.fields.products.label")}
              hint={t("seller.campaigns.fields.productsHint")}
              disabled={fieldsDisabled()}
            />
          </Show>
        </div>
      </Card>

      <div class="space-y-3">
        <Show when={canSubmit()}>
          <p class="text-sm text-gray-500 dark:text-gray-400">
            {t("seller.campaigns.submitRequirements")}
          </p>
        </Show>
        <div class="flex flex-wrap gap-3">
          <Show when={editable()}>
            <Button onClick={handleSave} disabled={busy()} loading={mutation() === "save"}>
              {t("seller.campaigns.save")}
            </Button>
          </Show>
          <Show when={canSubmit()}>
            <Button
              variant="outline"
              onClick={handleSubmit}
              disabled={busy() || !submitReady()}
              loading={mutation() === "submit"}
            >
              {t("seller.campaigns.submit")}
            </Button>
          </Show>
          <Show when={storefrontUrl()}>
            {(url) => (
              <LinkButton href={url()} variant="outline">
                {t("seller.campaigns.viewOnStorefront")}
              </LinkButton>
            )}
          </Show>
          <Show when={canArchive()}>
            <Button
              variant="outline"
              onClick={() => setPendingAction("archive")}
              disabled={busy()}
            >
              {t("seller.campaigns.archive")}
            </Button>
          </Show>
          <Show when={canDelete()}>
            <Button
              variant="destructive"
              onClick={() => setPendingAction("delete")}
              disabled={busy()}
            >
              {t("seller.campaigns.delete")}
            </Button>
          </Show>
        </div>
      </div>

      <Show when={pendingAction()}>
        {(action) => (
          <ConfirmDialog
            isOpen={true}
            onClose={() => { if (!busy()) setPendingAction(null); }}
            onConfirm={handleLifecycleConfirm}
            closeOnConfirm={false}
            title={
              action() === "archive"
                ? t("seller.campaigns.confirmArchiveTitle")
                : t("seller.campaigns.confirmDeleteTitle")
            }
            description={
              action() === "archive"
                ? t("seller.campaigns.confirmArchiveDescription")
                : t("seller.campaigns.confirmDeleteDescription")
            }
            confirmLabel={
              action() === "archive" ? t("seller.campaigns.archive") : t("seller.campaigns.delete")
            }
            variant="danger"
            loading={mutation() === "archive" || mutation() === "delete"}
          />
        )}
      </Show>
    </div>
  );
}
