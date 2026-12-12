import { createMemo, createSignal, type Accessor } from "solid-js";
import { generatePlantDraft, getPlantAiDraftStatus } from "~/lib/api/endpoints/seller/plants.api";
import { ApiError } from "~/lib/api/types";
import { toaster } from "~/components/ui/Toast";
import type { PlantFormState } from "~/lib/types/plant-form";
import type { Locale } from "~/i18n";
import {
  hasPlantAiDraftSignals,
  isPhotoOnlyPlantAiRequest,
  mergePlantAiDraftIntoForm,
  toPlantAiDraftRequest,
} from "./merge-plant-ai-draft";

export function resolvePlantAiErrorMessage(error: unknown, t: (key: string) => string): string {
  if (!(error instanceof ApiError)) {
    return t("seller.products.newPlant.aiDraft.failed");
  }

  switch (error.statusCode) {
    case 503:
      return error.message || t("seller.products.newPlant.aiDraft.disabled");
    case 429:
      return t("seller.products.newPlant.aiDraft.rateLimited");
    case 422:
      return t("seller.products.newPlant.aiDraft.rejected");
    case 400:
      return error.message || t("seller.products.newPlant.aiDraft.imageError");
    case 502:
    case 504:
      return error.message || t("seller.products.newPlant.aiDraft.failed");
    default:
      return error.message || t("seller.products.newPlant.aiDraft.failed");
  }
}

interface PlantAiDraftOptions {
  form: PlantFormState;
  setForm: (update: (draft: PlantFormState) => void) => void;
  locale: Accessor<Locale>;
  t: (key: string) => string;
  isSlugManual: Accessor<boolean>;
  thumbnailPreview: Accessor<string | null | undefined>;
}

export function usePlantAiDraft(options: PlantAiDraftOptions) {
  const { form, setForm, locale, t, isSlugManual, thumbnailPreview } = options;
  const plantAiStatus = createMemo(async () => {
    try {
      return await getPlantAiDraftStatus();
    } catch {
      return { enabled: false };
    }
  });

  const plantAiEnabled = createMemo(() => plantAiStatus()?.enabled === true);

  const [isGeneratingAiDraft, setIsGeneratingAiDraft] = createSignal(false);
  const [aiDraftApplied, setAiDraftApplied] = createSignal(false);
  const [aiVariantFilled, setAiVariantFilled] = createSignal(false);

  const canGenerateAiDraft = createMemo(() =>
    hasPlantAiDraftSignals(
      toPlantAiDraftRequest(form, { localeHint: locale() }),
    ),
  );

  const isPhotoOnlyAiDraft = createMemo(() =>
    isPhotoOnlyPlantAiRequest(
      toPlantAiDraftRequest(form, { localeHint: locale() }),
    ),
  );

  const handleGenerateAiDraft = async () => {
    if (!canGenerateAiDraft() || isGeneratingAiDraft()) return;

    setIsGeneratingAiDraft(true);
    try {
      const request = toPlantAiDraftRequest(form, { localeHint: locale() });
      const draft = await generatePlantDraft(request);
      const merged = mergePlantAiDraftIntoForm(form, draft);

      setForm((draft) => { draft["translations"] = merged.translations; });
      setForm((draft) => { draft["plantDetails"] = merged.plantDetails; });
      setForm((draft) => { draft["careGuide"] = merged.careGuide; });
      setForm((draft) => { draft["variants"] = merged.variants; });
      if (!isSlugManual()) {
        setForm((draft) => { draft["slug"] = merged.slug; });
      }

      const thumbnailMediaId = request.thumbnailMediaId;
      if (thumbnailMediaId) {
        setForm((draft) => { draft.thumbnail = {
          id: form.thumbnail.id ?? thumbnailMediaId,
          url: form.thumbnail.url ?? thumbnailPreview() ?? null,
        }; });
      }

      setAiVariantFilled(Boolean(draft.defaultVariant));
      setAiDraftApplied(true);
      toaster.success(t("seller.products.newPlant.aiDraft.success"));
    } catch (error) {
      toaster.error(resolvePlantAiErrorMessage(error, t));
    } finally {
      setIsGeneratingAiDraft(false);
    }
  };

  return {
    plantAiEnabled,
    canGenerateAiDraft,
    isPhotoOnlyAiDraft,
    isGeneratingAiDraft,
    aiDraftApplied,
    aiVariantFilled,
    handleGenerateAiDraft,
  };
}
