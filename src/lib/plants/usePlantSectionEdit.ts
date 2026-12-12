import { createEffect, createSignal, type Accessor } from "solid-js";
import { createStore, reconcile } from "solid-js";
import { useAction } from "@solidjs/router";
import { useI18n } from "~/i18n";
import { toaster } from "~/components/ui/Toast";
import { showSubscriptionGateToast } from "~/lib/subscription/subscription-gate-ui";
import { fromPlantDetailToForm, createEmptyForm } from "~/lib/types/plant-form";
import type { PlantFormState } from "~/lib/types/plant-form";
import type { PlantDetail } from "~/lib/api/types/seller.types";
import {
  type PlantSectionId,
  type FormErrors,
  validateSection,
  cloneForm,
} from "./plant-section-edit";
import { savePlantSectionAction, invalidateAfterSectionSave } from "./plant-section-actions";

export function usePlantSectionEdit(
  plantId: Accessor<string>,
  plant: Accessor<PlantDetail | undefined>,
) {
  const { t } = useI18n();
  const [editingSectionId, setEditingSectionId] = createSignal<PlantSectionId | null>(null);
  const [hasDraft, setHasDraft] = createSignal(false);
  const [draftForm, setDraftForm] = createStore<PlantFormState>(createEmptyForm());
  const [errors, setErrors] = createSignal<FormErrors>({});

  const saveTrigger = useAction(savePlantSectionAction);
  const [isSaving, setIsSaving] = createSignal(false);

  const startEdit = (sectionId: PlantSectionId, initialForm?: PlantFormState) => {
    if (isSaving()) return;
    const data = plant();
    if (!data) return;
    if (editingSectionId() && editingSectionId() !== sectionId) {
      resetEdit();
    }
    setDraftForm(reconcile(cloneForm(initialForm ?? fromPlantDetailToForm(data))));
    setHasDraft(true);
    setEditingSectionId(sectionId);
    setErrors({});
  };

  const resetEdit = () => {
    setEditingSectionId(null);
    setHasDraft(false);
    setErrors({});
  };

  // A route component is reused when only :plantId changes. A draft belongs to
  // the plant it was started on, so discard it instead of saving it elsewhere.
  createEffect(plantId, (id, previous) => {
    if (previous !== undefined && previous !== id) resetEdit();
  });

  const cancelEdit = () => {
    if (!isSaving()) resetEdit();
  };

  const isEditing = (sectionId: PlantSectionId) => editingSectionId() === sectionId;

  const persist = async (sectionId: PlantSectionId, form: PlantFormState, closeEditor: boolean) => {
    if (isSaving()) return false;
    const validationErrors = validateSection(sectionId, form, t);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toaster.error(t("seller.products.plantSection.validationFailed"));
      return false;
    }

    // Capture the target before awaiting so the save and its cache refresh agree.
    const targetPlantId = plantId();
    setIsSaving(true);
    setErrors({});
    try {
      const result = await saveTrigger({ plantId: targetPlantId, sectionId, form: cloneForm(form) });
      if (result?.success) {
        await invalidateAfterSectionSave(targetPlantId, sectionId);
        if (closeEditor) resetEdit();
        toaster.success(t("seller.products.plantSection.saved"));
        return true;
      }
      if (result?.success === false) {
        if (result.error.code === "SUBSCRIPTION_REQUIRED") {
          showSubscriptionGateToast(t("seller.subscription.errors.publishRequiresSubscription"), t("seller.subscription.gate.viewSubscription"));
          return false;
        }
        const apiErrors = result.error.validationErrors;
        if (apiErrors?.length) {
          const mapped: FormErrors = {};
          for (const e of apiErrors) mapped[e.field] = e.message;
          setErrors(mapped);
        }
        toaster.error(result.error.message || t("seller.products.plantSection.saveFailed"));
      } else {
        toaster.error(t("seller.products.plantSection.saveFailed"));
      }
      return false;
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("seller.products.plantSection.saveFailed"));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const save = async () => {
    const sectionId = editingSectionId();
    if (!sectionId || !hasDraft() || isSaving()) return;
    await persist(sectionId, draftForm, true);
  };

  const saveForm = (sectionId: PlantSectionId, form: PlantFormState) =>
    persist(sectionId, form, false);

  return {
    editingSectionId,
    draftForm,
    setDraftForm,
    hasDraft,
    errors,
    setErrors,
    startEdit,
    cancelEdit,
    save,
    saveForm,
    isEditing,
    isSaving,
  };
}
