import { createEffect, createSignal, Show, untrack } from "solid-js";
import { Modal } from "~/components/ui/Modal";
import Input from "~/components/ui/Input";
import Textarea from "~/components/ui/Textarea";
import Button from "~/components/ui/Button";
import { useI18n } from "~/i18n";
import type { Shop } from "~/lib/api/types/seller.types";
import { shopInfoSchema, type ShopInfoFormData } from "~/schemas/shop-info.schema";
import type { ShopTranslationDto } from "~/lib/api/endpoints/seller/shop-detail.api";

export interface ShopInfoEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    translations: {
      en: ShopTranslationDto;
      bn: ShopTranslationDto;
    };
  }) => Promise<any>;
  shop: Shop | null;
  isSaving?: boolean;
  shouldClose?: boolean;
}

export default function ShopInfoEditModal(props: ShopInfoEditModalProps) {

  createEffect(() => props.shouldClose, (shouldClose) => {
    if (shouldClose) {
      props.onClose();
    }
  });

  return (
    <Show when={props.isOpen}>
      <ShopInfoEditModalForm {...props} />
    </Show>
  );
}

function ShopInfoEditModalForm(props: ShopInfoEditModalProps) {
  const { t } = useI18n();
  // Snapshot once per open; do not replace an active draft during revalidation.
  const enTranslation = () => props.shop?.translations?.find((tr) => tr.locale === "en");
  const bnTranslation = () => props.shop?.translations?.find((tr) => tr.locale === "bn");

  const [values, setValues] = createSignal<ShopInfoFormData>(untrack(() => ({
      nameEn: enTranslation()?.name || "",
      descriptionEn: enTranslation()?.description || "",
      businessHoursEn: enTranslation()?.businessHours || "",
      nameBn: bnTranslation()?.name || "",
      descriptionBn: bnTranslation()?.description || "",
      businessHoursBn: bnTranslation()?.businessHours || "",
    })));
  const [errors, setErrors] = createSignal<Partial<Record<keyof ShopInfoFormData, string>>>({});
  const [submitted, setSubmitted] = createSignal(false);
  const [saving, setSaving] = createSignal(false);

  function validate(draft: ShopInfoFormData) {
    const result = shopInfoSchema.safeParse(draft);
    const next: Partial<Record<keyof ShopInfoFormData, string>> = {};
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string" && Object.hasOwn(draft, key)) {
          next[key as keyof ShopInfoFormData] = issue.message;
        }
      }
    }
    setErrors(next);
    return result.success;
  }

  function updateField(name: keyof ShopInfoFormData, value: string) {
    const next = { ...values(), [name]: value };
    setValues(next);
    if (submitted()) validate(next);
  }

  function fieldError(name: keyof ShopInfoFormData) {
    const message = errors()[name];
    return message?.includes(".") ? t(message) : message;
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (saving() || props.isSaving) return;
    setSubmitted(true);
    const draft = values();
    if (!validate(draft)) return;
    setSaving(true);
    try {
      await handleSubmit(draft);
    } finally {
      setSaving(false);
    }
  }

  const handleSubmit = async (values: ShopInfoFormData) => {
    try {
      await props.onSave({
        translations: {
          en: {
            name: values.nameEn.trim(),
            description: values.descriptionEn?.trim() || undefined,
            businessHours: values.businessHoursEn?.trim() || undefined,
          },
          bn: {
            name: values.nameBn.trim(),
            description: values.descriptionBn?.trim() || undefined,
            businessHours: values.businessHoursBn?.trim() || undefined,
          },
        },
      });
    } catch {
      // Modal stays open on error
    }
  };

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onClose}
      title={t("seller.shop.myShop.shopInfo.editTitle")}
      size="2xl"
    >
      <div class="overflow-y-auto px-1 space-y-4 custom-scrollbar" style="max-height: 70vh;">
        <form novalidate onSubmit={submit} class="space-y-6">
          <div class="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div class="space-y-4">
              <div class="flex items-center gap-2 mb-2">
                <div class="w-7 h-7 rounded-lg bg-gradient-to-br from-forest-500 to-forest-600 flex items-center justify-center">
                  <span class="text-white text-xs font-bold">EN</span>
                </div>
                <h6 class="font-bold text-gray-900 dark:text-gray-100">
                  {t("seller.shop.myShop.shopInfo.english")}
                </h6>
              </div>
              <Input
                    name="nameEn"
                    onInput={(event) => updateField("nameEn", event.currentTarget.value)}
                    label={t("seller.shop.myShop.shopInfo.name")}
                    value={values().nameEn || ""}
                    error={fieldError("nameEn")}
                    required
                  />
              <Textarea
                    name="descriptionEn"
                    onInput={(event) => updateField("descriptionEn", event.currentTarget.value)}
                    label={t("seller.shop.myShop.shopInfo.description")}
                    value={values().descriptionEn || ""}
                    error={fieldError("descriptionEn")}
                    rows={4}
                  />
              <Input
                    name="businessHoursEn"
                    onInput={(event) => updateField("businessHoursEn", event.currentTarget.value)}
                    label={t("seller.shop.myShop.shopInfo.businessHours")}
                    value={values().businessHoursEn || ""}
                    error={fieldError("businessHoursEn")}
                  />
            </div>

            <div class="space-y-4">
              <div class="flex items-center gap-2 mb-2">
                <div class="w-7 h-7 rounded-lg bg-gradient-to-br from-terracotta-500 to-terracotta-600 flex items-center justify-center">
                  <span class="text-white text-xs font-bold">বা</span>
                </div>
                <h6 class="font-bold text-gray-900 dark:text-gray-100">
                  {t("seller.shop.myShop.shopInfo.bengali")}
                </h6>
              </div>
              <Input
                    name="nameBn"
                    onInput={(event) => updateField("nameBn", event.currentTarget.value)}
                    label={t("seller.shop.myShop.shopInfo.name")}
                    value={values().nameBn || ""}
                    error={fieldError("nameBn")}
                    required
                  />
              <Textarea
                    name="descriptionBn"
                    onInput={(event) => updateField("descriptionBn", event.currentTarget.value)}
                    label={t("seller.shop.myShop.shopInfo.description")}
                    value={values().descriptionBn || ""}
                    error={fieldError("descriptionBn")}
                    rows={4}
                  />
              <Input
                    name="businessHoursBn"
                    onInput={(event) => updateField("businessHoursBn", event.currentTarget.value)}
                    label={t("seller.shop.myShop.shopInfo.businessHours")}
                    value={values().businessHoursBn || ""}
                    error={fieldError("businessHoursBn")}
                  />
            </div>
          </div>

          <div class="flex gap-3 pt-4 mt-4 border-t border-gray-200 dark:border-gray-700">
            <Button variant="outline" type="button" onClick={props.onClose} disabled={props.isSaving || saving()} class="flex-1">
              {t("common.cancel")}
            </Button>
            <Button variant="primary" type="submit" loading={props.isSaving || saving()} class="flex-1">
              {(props.isSaving || saving()) ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
