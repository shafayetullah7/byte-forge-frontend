import { createEffect, createSignal, Show, untrack } from "solid-js";
import { Modal } from "~/components/ui/Modal";
import Input from "~/components/ui/Input";
import Button from "~/components/ui/Button";
import { useI18n } from "~/i18n";
import type { ShopContact, UpdateContactDto } from "~/lib/api/endpoints/seller/shop-detail.api";
import { contactSchema, type ContactFormData } from "~/schemas/contact.schema";

export interface ContactEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: UpdateContactDto) => Promise<any>;
  contact: ShopContact | null;
  isSaving?: boolean;
  shouldClose?: boolean;
}

export default function ContactEditModal(props: ContactEditModalProps) {

  // Close modal when parent signals success
  createEffect(() => props.shouldClose, (shouldClose) => {
    if (shouldClose) {
      props.onClose();
    }
  });

  return (
    <Show when={props.isOpen}>
      <ContactEditModalForm {...props} />
    </Show>
  );
}

function ContactEditModalForm(props: ContactEditModalProps) {
  const { t } = useI18n();
  // Snapshot once per open; do not replace an active draft during revalidation.
  // Initialize form with existing contact data
  const [values, setValues] = createSignal<ContactFormData>(untrack(() => ({
      businessEmail: props.contact?.businessEmail || "",
      phone: props.contact?.phone || "",
      alternativePhone: props.contact?.alternativePhone || "",
      whatsapp: props.contact?.whatsapp || "",
      telegram: props.contact?.telegram || "",
      facebook: props.contact?.facebook || "",
      instagram: props.contact?.instagram || "",
      x: props.contact?.x || "",
    })));
  const [errors, setErrors] = createSignal<Partial<Record<keyof ContactFormData, string>>>({});
  const [submitted, setSubmitted] = createSignal(false);
  const [saving, setSaving] = createSignal(false);

  function validate(draft: ContactFormData) {
    const result = contactSchema.safeParse(draft);
    const next: Partial<Record<keyof ContactFormData, string>> = {};
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string" && Object.hasOwn(draft, key)) {
          next[key as keyof ContactFormData] = issue.message;
        }
      }
    }
    setErrors(next);
    return result.success;
  }

  function updateField(name: keyof ContactFormData, value: string) {
    const next = { ...values(), [name]: value };
    setValues(next);
    if (submitted()) validate(next);
  }

  function fieldError(name: keyof ContactFormData) {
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

  const handleSubmit = async (values: ContactFormData) => {
    
    // Clean up empty strings to undefined for optional fields
    const cleanedData: UpdateContactDto = {};
    (Object.keys(values) as Array<keyof ContactFormData>).forEach((key) => {
      const value = values[key];
      if (value && typeof value === 'string' && value.trim() !== '') {
        cleanedData[key] = value.trim();
      }
    });
    
    try {
      await props.onSave(cleanedData);
      // Modal will close only if parent's createEffect sees success
    } catch {
      // Modal stays open on error
    }
  };

  // Section header component
  const SectionHeader = (props: { icon: string; title: string }) => (
    <div class="flex items-center gap-2 mb-4">
      <div class="w-7 h-7 rounded-lg bg-gradient-to-br from-terracotta-500 to-terracotta-600 flex items-center justify-center">
        <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d={props.icon} />
        </svg>
      </div>
      <h6 class="font-bold text-gray-900 dark:text-gray-100">{props.title}</h6>
    </div>
  );

  return (
    <Modal 
      isOpen={props.isOpen} 
      onClose={props.onClose} 
      title={t("seller.shop.myShop.contactAndSocial.editTitle")}
      size="2xl"
    >
      <div class="overflow-y-auto px-1 space-y-4 custom-scrollbar" style="max-height: 70vh;">
        <form novalidate onSubmit={submit} class="space-y-6">
          {/* Contact Information Section */}
          <div>
            <SectionHeader
              icon="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
              title={t("seller.shop.myShop.contactAndSocial.contactDetails")}
            />

            <div class="space-y-4">
              <Input
                    name="businessEmail"
                    onInput={(event) => updateField("businessEmail", event.currentTarget.value)}
                    label={t("seller.shop.myShop.contactAndSocial.email")}
                    value={values().businessEmail || ""}
                    placeholder="shop@example.com"
                    type="email"
                    error={fieldError("businessEmail")}
                  />

              <Input
                    name="phone"
                    onInput={(event) => updateField("phone", event.currentTarget.value)}
                    label={t("seller.shop.myShop.contactAndSocial.phone")}
                    value={values().phone || ""}
                    placeholder="+8801XXXXXXXXX"
                    type="tel"
                    error={fieldError("phone")}
                  />

              <Input
                    name="alternativePhone"
                    onInput={(event) => updateField("alternativePhone", event.currentTarget.value)}
                    label={t("seller.shop.myShop.contactAndSocial.alternativePhone")}
                    value={values().alternativePhone || ""}
                    placeholder="+8801XXXXXXXXX"
                    type="tel"
                    error={fieldError("alternativePhone")}
                  />

              <Input
                    name="whatsapp"
                    onInput={(event) => updateField("whatsapp", event.currentTarget.value)}
                    label={t("seller.shop.myShop.contactAndSocial.whatsapp")}
                    value={values().whatsapp || ""}
                    placeholder="+8801XXXXXXXXX"
                    type="tel"
                    error={fieldError("whatsapp")}
                  />

              <Input
                    name="telegram"
                    onInput={(event) => updateField("telegram", event.currentTarget.value)}
                    label={t("seller.shop.myShop.contactAndSocial.telegram")}
                    value={values().telegram || ""}
                    placeholder="@username"
                    error={fieldError("telegram")}
                  />
            </div>
          </div>

          {/* Social Media Section */}
          <div>
            <SectionHeader
              icon="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.5-1.5"
              title={t("seller.shop.myShop.contactAndSocial.socialMedia")}
            />

            <div class="space-y-4">
              <Input
                    name="facebook"
                    onInput={(event) => updateField("facebook", event.currentTarget.value)}
                    label={t("seller.shop.myShop.contactAndSocial.facebook")}
                    value={values().facebook || ""}
                    placeholder="https://facebook.com/your-page"
                    type="url"
                    error={fieldError("facebook")}
                  />

              <Input
                    name="instagram"
                    onInput={(event) => updateField("instagram", event.currentTarget.value)}
                    label={t("seller.shop.myShop.contactAndSocial.instagram")}
                    value={values().instagram || ""}
                    placeholder="https://instagram.com/your-profile"
                    type="url"
                    error={fieldError("instagram")}
                  />

              <Input
                    name="x"
                    onInput={(event) => updateField("x", event.currentTarget.value)}
                    label={t("seller.shop.myShop.contactAndSocial.x")}
                    value={values().x || ""}
                    placeholder="https://twitter.com/your-profile"
                    type="url"
                    error={fieldError("x")}
                  />
            </div>
          </div>

          {/* Action Buttons */}
          <div class="flex gap-3 pt-4 mt-4 border-t border-gray-200 dark:border-gray-700">
            <Button
              variant="outline"
              type="button"
              onClick={props.onClose}
              disabled={props.isSaving || saving()}
              class="flex-1"
            >
              {t("common.cancel")}
            </Button>
            <Button
              variant="primary"
              type="submit"
              loading={props.isSaving || saving()}
              class="flex-1"
            >
              {(props.isSaving || saving()) ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
