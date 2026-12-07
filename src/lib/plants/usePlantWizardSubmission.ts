import { createSignal, type Accessor } from "solid-js";
import { useAction, useNavigate } from "@solidjs/router";
import { invalidatePlants } from "~/lib/api/endpoints/seller/plants.api";
import { toaster } from "~/components/ui/Toast";
import { toCreatePlantDto, type PlantFormState } from "~/lib/types/plant-form";
import { findFirstStepWithError, type FormErrors } from "./plant-wizard-validation";
import { savePlantAction } from "./plant-wizard-actions";

interface PlantWizardSubmissionOptions {
  form: PlantFormState;
  effectiveSlug: Accessor<string>;
  collectValidationErrors: () => FormErrors;
  setErrors: (errors: FormErrors) => void;
  goToStep: (step: number) => void;
  t: (key: string) => string;
}

export function usePlantWizardSubmission(options: PlantWizardSubmissionOptions) {
  const { form, effectiveSlug, collectValidationErrors, setErrors, goToStep, t } = options;
  const navigate = useNavigate();
  const savePlantTrigger = useAction(savePlantAction);
  const [isSubmitting, setIsSubmitting] = createSignal(false);
  const [plantCreated, setPlantCreated] = createSignal(false);
  const [validationErrors, setValidationErrors] = createSignal<{ field: string; message: string }[]>([]);
  // A synchronous lock prevents reentrant submissions before reactive updates flush.
  let inFlight = false;
  let created = false;

  const handleSaveResult = (result: Awaited<ReturnType<typeof savePlantTrigger>>) => {
    if (!result) return;

    if (result.success === true) {
      created = true;
      setPlantCreated(true);
      setValidationErrors([]);
      const plantId = result.id;
      if (plantId) {
        invalidatePlants();
        toaster.success(t("seller.products.newPlant.plantCreated"));
        navigate(`/app/seller/products/plants/${plantId}`);
      }
    } else if (result.success === false && result.error) {
      const errs = result.error.validationErrors;
      if (errs && errs.length > 0) {
        setValidationErrors(errs);
      } else {
        setValidationErrors([]);
        const msg =
          result.error.code === "QUOTA_EXCEEDED"
            ? t("seller.products.newPlant.preVerificationDraftCapReached")
            : result.error.message || t("seller.products.newPlant.createFailed");
        toaster.error(msg);
      }
    }
  };

  const validateAll = (): FormErrors => {
    const newErrors = collectValidationErrors();
    setErrors(newErrors);
    return newErrors;
  };

  // ---- Submission ----
  const handleSubmit = async (saveAsDraft: boolean) => {
    if (inFlight || created) return;
    const allErrors = validateAll();
    if (Object.keys(allErrors).length > 0 && !saveAsDraft) {
      const firstErrorStep = findFirstStepWithError(allErrors);
      goToStep(firstErrorStep);
      toaster.error(`${Object.keys(allErrors).length} ${t("seller.products.newPlant.fieldsNeedAttention")}`);
      return;
    }

    if (saveAsDraft && allErrors["thumbnail"]) {
      toaster.error(t("seller.products.newPlant.thumbnailRequired"));
      return;
    }

    const dto = toCreatePlantDto({
      ...form,
      slug: effectiveSlug().trim(),
    });
    inFlight = true;
    setIsSubmitting(true);
    setValidationErrors([]);
    try {
      const result = await savePlantTrigger({ dto, saveAsDraft });
      handleSaveResult(result);
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("seller.products.newPlant.createFailed"));
    } finally {
      inFlight = false;
      setIsSubmitting(false);
    }
  };

  return { isSubmitting, plantCreated, validationErrors, clearValidationErrors: () => setValidationErrors([]), handleSubmit };
}
