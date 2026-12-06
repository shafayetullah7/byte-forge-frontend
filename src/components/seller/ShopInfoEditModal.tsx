import { createEffect, Show, untrack } from "solid-js";
import { Modal } from "~/components/ui/Modal";
import Input from "~/components/ui/Input";
import Textarea from "~/components/ui/Textarea";
import Button from "~/components/ui/Button";
import { createForm } from "@modular-forms/solid";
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

  createEffect(() => {
    if (props.shouldClose) {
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

  const [, { Form, Field }] = createForm<ShopInfoFormData>({
    initialValues: untrack(() => ({
      nameEn: enTranslation()?.name || "",
      descriptionEn: enTranslation()?.description || "",
      businessHoursEn: enTranslation()?.businessHours || "",
      nameBn: bnTranslation()?.name || "",
      descriptionBn: bnTranslation()?.description || "",
      businessHoursBn: bnTranslation()?.businessHours || "",
    })),
    validate: (values) => {
      const result = shopInfoSchema.safeParse(values);
      if (result.success) {
        return {};
      }
      const errors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        if (issue.path.length > 0) {
          const fieldPath = issue.path.join(".");
          const message = issue.message;
          errors[fieldPath] = message.includes(".") ? t(message) : message;
        }
      });
      return errors;
    },
  });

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
        <Form onSubmit={handleSubmit} class="space-y-6">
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
              <Field name="nameEn">
                {(field, fieldProps) => (
                  <Input
                    {...fieldProps}
                    label={t("seller.shop.myShop.shopInfo.name")}
                    value={field.value || ""}
                    error={field.error}
                    required
                  />
                )}
              </Field>
              <Field name="descriptionEn">
                {(field, fieldProps) => (
                  <Textarea
                    {...fieldProps}
                    label={t("seller.shop.myShop.shopInfo.description")}
                    value={field.value || ""}
                    error={field.error}
                    rows={4}
                  />
                )}
              </Field>
              <Field name="businessHoursEn">
                {(field, fieldProps) => (
                  <Input
                    {...fieldProps}
                    label={t("seller.shop.myShop.shopInfo.businessHours")}
                    value={field.value || ""}
                    error={field.error}
                  />
                )}
              </Field>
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
              <Field name="nameBn">
                {(field, fieldProps) => (
                  <Input
                    {...fieldProps}
                    label={t("seller.shop.myShop.shopInfo.name")}
                    value={field.value || ""}
                    error={field.error}
                    required
                  />
                )}
              </Field>
              <Field name="descriptionBn">
                {(field, fieldProps) => (
                  <Textarea
                    {...fieldProps}
                    label={t("seller.shop.myShop.shopInfo.description")}
                    value={field.value || ""}
                    error={field.error}
                    rows={4}
                  />
                )}
              </Field>
              <Field name="businessHoursBn">
                {(field, fieldProps) => (
                  <Input
                    {...fieldProps}
                    label={t("seller.shop.myShop.shopInfo.businessHours")}
                    value={field.value || ""}
                    error={field.error}
                  />
                )}
              </Field>
            </div>
          </div>

          <div class="flex gap-3 pt-4 mt-4 border-t border-gray-200 dark:border-gray-700">
            <Button variant="outline" type="button" onClick={props.onClose} disabled={props.isSaving} class="flex-1">
              {t("common.cancel")}
            </Button>
            <Button variant="primary" type="submit" loading={props.isSaving} class="flex-1">
              {props.isSaving ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </Form>
      </div>
    </Modal>
  );
}
