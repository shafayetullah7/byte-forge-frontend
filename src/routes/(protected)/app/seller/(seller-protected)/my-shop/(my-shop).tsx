import { refreshShopMutationCaches } from "~/lib/shop/shop-cache";
import { createMutationGate } from "~/lib/hooks/createMutationGate";
import { useAction, type RouteDefinition } from "@solidjs/router";
import { Loading, Show, createMemo, createSignal } from "solid-js";
import { SafeErrorBoundary, InlineErrorFallback } from "~/components/errors";
import ShopHeader from "~/components/seller/ShopHeader";
import ShopStatusCard from "~/components/seller/ShopStatusCard";
import BilingualInfoCard from "~/components/seller/BilingualInfoCard";
import ContactInfoCard from "~/components/seller/ContactInfoCard";
import AddressCard from "~/components/seller/AddressCard";
import ContactEditModal from "~/components/seller/ContactEditModal";
import ShopBrandingModal from "~/components/seller/ShopBrandingModal";
import ShopInfoEditModal from "~/components/seller/ShopInfoEditModal";
import { useI18n } from "~/i18n";
import { toaster } from "~/components/ui/Toast";
import { getShop } from "~/lib/context/shop-context";
import { type UpdateAddressDto, type UpdateContactDto, type UpdateShopInfoDto } from "~/lib/api/endpoints/seller/shop-detail.api";
import { ShopIcon, PlusIcon, BoltIcon, PackageIcon, EyeIcon, CheckCircleIcon } from "~/components/icons";
import {
  updateAddressAction,
  updateBrandingAction,
  updateContactAction,
  updateShopInfoAction,
  type ShopMutationResult,
} from "./shop.actions";

export const route = {
  preload: () => getShop(),
} satisfies RouteDefinition;

export default function MyShopPage() {
  const { t, locale } = useI18n();
  const [shouldCloseModal, setShouldCloseModal] = createSignal(false);
  const addressTrigger = useAction(updateAddressAction);
  const contactTrigger = useAction(updateContactAction);
  const brandingTrigger = useAction(updateBrandingAction);
  const shopInfoTrigger = useAction(updateShopInfoAction);
  const { pending, tryStart, finish } = createMutationGate<"address" | "contact" | "branding" | "shopInfo">();
  const shopData = createMemo(() => getShop(), { deferStream: true });


  // Reset close signal when modal is manually closed
  const handleModalClose = () => {
    setShouldCloseModal(false);
  };

  // Helper to map field paths to user-friendly labels
  const mapFieldToLabel = (field: string): string => {
    const fieldLabels: Record<string, { en: string; bn: string }> = {
      'translations.en.street': { en: 'Street (English)', bn: 'রাস্তা (ইংরেজি)' },
      'translations.bn.street': { en: 'Street (Bengali)', bn: 'রাস্তা (বাংলা)' },
      'translations.en.country': { en: 'Country (English)', bn: 'দেশ (ইংরেজি)' },
      'translations.bn.country': { en: 'Country (Bengali)', bn: 'দেশ (বাংলা)' },
      'translations.en.division': { en: 'Division (English)', bn: 'বিভাগ (ইংরেজি)' },
      'translations.bn.division': { en: 'Division (Bengali)', bn: 'বিভাগ (বাংলা)' },
      'translations.en.district': { en: 'District (English)', bn: 'জেলা (ইংরেজি)' },
      'translations.bn.district': { en: 'District (Bengali)', bn: 'জেলা (বাংলা)' },
      'postalCode': { en: 'Postal Code', bn: 'পোস্টাল কোড' },
      'latitude': { en: 'Latitude', bn: 'অক্ষাংশ' },
      'longitude': { en: 'Longitude', bn: 'দ্রাঘিমাংশ' },
      'googleMapsLink': { en: 'Google Maps Link', bn: 'গুগল ম্যাপস লিঙ্ক' },
    };
    
    const label = fieldLabels[field];
    if (!label) return field;
    
    // Return label in current language
    return locale() === 'bn' ? label.bn : label.en;
  };

  // Helper to handle address update errors
  const handleAddressError = (errorData: Extract<ShopMutationResult, { success: false }>["error"]) => {
    if (errorData.validationErrors && errorData.validationErrors.length > 0) {
      const fieldErrors = errorData.validationErrors.map((err) => {
        const fieldName = mapFieldToLabel(err.field);
        return `${fieldName}: ${err.message}`;
      }).join('\n');
      toaster.error(fieldErrors);
    } else {
      const message = errorData.message || "seller.shop.myShop.addressUpdateFailed";
      const displayMessage = message.includes(".") ? t(message) : message;
      toaster.error(displayMessage);
    }
  };

  const [shouldCloseContactModal, setShouldCloseContactModal] = createSignal(false);
  const [isContactModalOpen, setIsContactModalOpen] = createSignal(false);
  const [shouldCloseBrandingModal, setShouldCloseBrandingModal] = createSignal(false);
  const [isBrandingModalOpen, setIsBrandingModalOpen] = createSignal(false);
  const [shouldCloseInfoModal, setShouldCloseInfoModal] = createSignal(false);
  const [isInfoModalOpen, setIsInfoModalOpen] = createSignal(false);

  const runMutation = async (
    kind: "address" | "contact" | "branding" | "shopInfo",
    mutate: () => Promise<ShopMutationResult | undefined>,
    onSuccess: () => void,
    onError: (error: Extract<ShopMutationResult, { success: false }>["error"]) => void,
    failureMessage: string,
  ) => {
    if (pending()) return;
    if (!tryStart(kind)) return;
    try {
      const result = await mutate();
      if (result?.success === true) {
        await refreshShopMutationCaches();
        onSuccess();
      } else if (result?.success === false) {
        onError(result.error);
      } else {
        onError({ message: failureMessage });
      }
      return result;
    } catch (error) {
      const result: ShopMutationResult = {
        success: false,
        error: { message: error instanceof Error ? error.message : failureMessage },
      };
      onError(result.error);
      return result;
    } finally {
      finish();
    }
  };

  const handleSaveAddress = (data: UpdateAddressDto) => {
    const cleanedData: UpdateAddressDto = {
      postalCode: data.postalCode?.trim() || undefined,
      latitude: data.latitude?.trim() || undefined,
      longitude: data.longitude?.trim() || undefined,
      googleMapsLink: data.googleMapsLink?.trim() || undefined,
      translations: data.translations,
    };
    return runMutation(
      "address",
      () => addressTrigger(cleanedData),
      () => setShouldCloseModal(true),
      handleAddressError,
      t("seller.shop.myShop.addressUpdateFailed"),
    );
  };

  const handleSaveContact = (data: UpdateContactDto) => {
    const cleanedData: UpdateContactDto = {};
    (Object.keys(data) as Array<keyof UpdateContactDto>).forEach((key) => {
      const value = data[key];
      if (value && typeof value === "string") {
        cleanedData[key] = value.trim() || undefined;
      }
    });
    return runMutation(
      "contact",
      () => contactTrigger(cleanedData),
      () => {
        toaster.success(t("seller.shop.myShop.contactAndSocial.saveSuccess"));
        setShouldCloseContactModal(true);
      },
      (error) => toaster.error(error.message || t("seller.shop.myShop.contactAndSocial.saveFailed")),
      t("seller.shop.myShop.contactAndSocial.saveFailed"),
    );
  };

  const handleContactModalClose = () => {
    setIsContactModalOpen(false);
    setShouldCloseContactModal(false);
  };

  const handleSaveBranding = (logoId: string | undefined, bannerId: string | undefined) =>
    runMutation(
      "branding",
      () => brandingTrigger({ logoId, bannerId }),
      () => {
        toaster.success(t("seller.shop.myShop.branding.saveSuccess"));
        setShouldCloseBrandingModal(true);
      },
      (error) => toaster.error(error.message || t("seller.shop.myShop.branding.saveFailed")),
      t("seller.shop.myShop.branding.saveFailed"),
    );

  const handleBrandingModalClose = () => {
    setIsBrandingModalOpen(false);
    setShouldCloseBrandingModal(false);
  };

  const handleSaveInfo = (data: UpdateShopInfoDto) =>
    runMutation(
      "shopInfo",
      () => shopInfoTrigger(data),
      () => {
        toaster.success(t("seller.shop.myShop.shopInfo.saveSuccess"));
        setShouldCloseInfoModal(true);
      },
      (error) => toaster.error(error.message || t("seller.shop.myShop.shopInfo.saveFailed")),
      t("seller.shop.myShop.shopInfo.saveFailed"),
    );

  const handleInfoModalClose = () => {
    setIsInfoModalOpen(false);
    setShouldCloseInfoModal(false);
  };

  const statusConfig = createMemo(() => {
    const shopStatus = shopData()?.status ?? "DRAFT";
    
    const configs: Record<string, { color: "default" | "forest" | "sage" | "terracotta" | "cream"; label: string; description: string }> = {
      DRAFT: {
        color: "cream",
        label: t("seller.shop.myShop.status.draft.label"),
        description: t("seller.shop.myShop.status.draft.description"),
      },
      PENDING_VERIFICATION: {
        color: "sage",
        label: t("seller.shop.myShop.status.pendingReview.label"),
        description: t("seller.shop.myShop.status.pendingReview.description"),
      },
      APPROVED: {
        color: "forest",
        label: t("seller.shop.myShop.status.approved.label"),
        description: t("seller.shop.myShop.status.approved.description"),
      },
      ACTIVE: {
        color: "forest",
        label: t("seller.shop.myShop.status.active.label"),
        description: t("seller.shop.myShop.status.active.description"),
      },
      REJECTED: {
        color: "terracotta",
        label: t("seller.shop.myShop.status.rejected.label"),
        description: t("seller.shop.myShop.status.rejected.description"),
      },
      SUSPENDED: {
        color: "terracotta",
        label: t("seller.shop.myShop.status.suspended.label"),
        description: t("seller.shop.myShop.status.suspended.description"),
      },
    };

    return configs[shopStatus as keyof typeof configs];
  });

  return (
    <SafeErrorBoundary
      fallback={(err, reset) => (
        <InlineErrorFallback error={err} reset={reset} label="my shop" />
      )}
    >
      <div class="min-h-screen">
        <div class="mx-auto max-w-[1400px]">
          {/* Page Header */}
          <div class="mb-8">
            <div class="flex items-center gap-3">
              <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-terracotta-500 to-terracotta-600 flex items-center justify-center shadow-md shadow-terracotta-500/20">
                <ShopIcon class="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 class="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">
                  {t("seller.shop.myShop.pageTitle")}
                </h1>
                <p class="text-base text-gray-600 dark:text-gray-400">
                  {t("seller.shop.myShop.pageSubtitle")}
                </p>
              </div>
            </div>
          </div>

          <Loading fallback={
            <div class="space-y-8">
              <div class="h-72 bg-white/50 dark:bg-forest-900/50 backdrop-blur-sm rounded-2xl animate-pulse" />
              <div class="h-32 bg-white/50 dark:bg-forest-900/50 backdrop-blur-sm rounded-2xl animate-pulse" />
              <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div class="h-64 bg-white/50 dark:bg-forest-900/50 backdrop-blur-sm rounded-2xl animate-pulse" />
                <div class="h-64 bg-white/50 dark:bg-forest-900/50 backdrop-blur-sm rounded-2xl animate-pulse" />
              </div>
            </div>
          }>
            <Show when={shopData()} fallback={<div class="bg-white dark:bg-forest-800 rounded-2xl p-12 text-center shadow-xl border border-gray-200 dark:border-gray-700">
                    <div class="flex flex-col items-center justify-center py-8">
                      <div class="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-terracotta-500 to-terracotta-600 flex items-center justify-center shadow-lg shadow-terracotta-500/30">
                        <ShopIcon class="w-11 h-11 text-white" />
                      </div>
                      <h2 class="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-3">
                        {t("seller.shop.myShop.noShopYet.title")}
                      </h2>
                      <p class="text-gray-600 dark:text-gray-400 mb-8 max-w-md mx-auto leading-relaxed">
                        {t("seller.shop.myShop.noShopYet.description")}
                      </p>
                      <a href="/app/seller/setup-shop">
                        <button class="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-terracotta-500 to-terracotta-600 hover:from-terracotta-600 hover:to-terracotta-700 text-white rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all">
                          <PlusIcon class="w-5 h-5" />
                          {t("seller.shop.myShop.noShopYet.createButton")}
                        </button>
                      </a>
                    </div>
                  </div>}>
              {(shop) => {
                const enTranslation = () => shop().translations?.find(t => t.locale === "en");
                const bnTranslation = () => shop().translations?.find(t => t.locale === "bn");
                return (
                  <div class="space-y-8">
                  {/* Header with Logo & Banner */}
                  <ShopHeader
                    logo={shop().logo}
                    banner={shop().banner}
                    slug={shop().slug}
                    onEdit={() => setIsBrandingModalOpen(true)}
                  />

                  {/* Status Card */}
                  <ShopStatusCard
                    shopName={enTranslation()?.name ?? ""}
                    bengaliName={bnTranslation()?.name ?? ""}
                    status={shop().status}
                    slug={shop().slug}
                    statusConfig={statusConfig()}
                  />

                  {/* Shop Information - Bilingual */}
                  <BilingualInfoCard
                    enData={{
                      name: enTranslation()?.name,
                      description: enTranslation()?.description,
                      businessHours: enTranslation()?.businessHours,
                    }}
                    bnData={{
                      name: bnTranslation()?.name,
                      description: bnTranslation()?.description,
                      businessHours: bnTranslation()?.businessHours,
                    }}
                    onEdit={() => setIsInfoModalOpen(true)}
                  />

                  {/* Contact Information */}
                  <ContactInfoCard 
                    contact={shop().contact} 
                    onEdit={() => setIsContactModalOpen(true)}
                  />

                  {/* Contact Edit Modal */}
                  <ContactEditModal
                    isOpen={isContactModalOpen()}
                    onClose={handleContactModalClose}
                    onSave={handleSaveContact}
                    contact={shop().contact}
                    isSaving={pending() !== null}
                    shouldClose={shouldCloseContactModal()}
                  />

                  {/* Branding Edit Modal */}
                  <ShopBrandingModal
                    isOpen={isBrandingModalOpen()}
                    onClose={handleBrandingModalClose}
                    onSave={handleSaveBranding}
                    shop={shop()}
                    isSaving={pending() !== null}
                    shouldClose={shouldCloseBrandingModal()}
                  />

                  {/* Shop Info Edit Modal */}
                  <ShopInfoEditModal
                    isOpen={isInfoModalOpen()}
                    onClose={handleInfoModalClose}
                    onSave={handleSaveInfo}
                    shop={shop()}
                    isSaving={pending() !== null}
                    shouldClose={shouldCloseInfoModal()}
                  />

                  {/* Address */}
                  <AddressCard 
                    address={shop().address}
                    onSave={handleSaveAddress}
                    isSaving={pending() !== null}
                    shouldClose={shouldCloseModal()}
                    onClose={handleModalClose}
                  />

                  {/* Verification Navigation Card */}
                  <div class="bg-white dark:bg-forest-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 shadow-sm">
                    <div class="flex items-center justify-between">
                      <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-sage-500 to-sage-600 flex items-center justify-center shadow-md shadow-sage-500/20">
                          <BoltIcon class="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h3 class="font-bold text-gray-900 dark:text-gray-100">
                            {t("seller.shop().myShop.quickActions.verificationStatus")}
                          </h3>
                          <p class="text-sm text-gray-500 dark:text-gray-400">
                            {t("seller.verification.subtitle")}
                          </p>
                        </div>
                      </div>
                      <a href="/app/seller/verification" class="px-4 py-2 bg-sage-500 hover:bg-sage-600 text-white rounded-lg font-medium transition-colors">
                        {t("common.view")}
                      </a>
                    </div>
                  </div>

                   {/* Quick Actions Grid */}
                   <div class="bg-white dark:bg-forest-800 rounded-2xl p-6 sm:p-8 border border-gray-200 dark:border-gray-700 shadow-sm">
                     <div class="flex items-center justify-between mb-6 pb-4 border-b border-gray-200 dark:border-gray-700">
                       <div class="flex items-center gap-3">
                         <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-terracotta-500 to-terracotta-600 flex items-center justify-center shadow-md shadow-terracotta-500/20">
                           <BoltIcon class="w-5 h-5 text-white" />
                         </div>
                         <div>
                           <h3 class="text-lg font-bold text-gray-900 dark:text-gray-100">
                             {t("seller.shop().myShop.quickActions.title")}
                           </h3>
                           <p class="text-sm text-gray-500 dark:text-gray-400">
                             {t("seller.shop().myShop.quickActions.subtitle")}
                           </p>
                         </div>
                       </div>
                     </div>
                     
                      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {shop().status === "ACTIVE" && (
                           <a href="/app/seller/products">
                             <button class="w-full p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-terracotta-500 dark:hover:border-terracotta-500 hover:bg-terracotta-50 dark:hover:bg-terracotta-900/20 transition-all group text-left">
                               <div class="flex items-center gap-3">
                                 <div class="w-9 h-9 rounded-lg bg-gradient-to-br from-terracotta-500 to-terracotta-600 flex items-center justify-center flex-shrink-0">
                                   <PackageIcon class="w-4 h-4 text-white" />
                                 </div>
                                 <span class="font-semibold text-gray-900 dark:text-gray-100 group-hover:text-terracotta-600 dark:group-hover:text-terracotta-400 transition-colors">{t("seller.shop().myShop.quickActions.manageProducts")}</span>
                               </div>
                             </button>
                           </a>
                         )}

                         {shop().status === "APPROVED" && (
                           <div class="w-full p-4 rounded-xl border-2 border-sage-500 bg-sage-50 dark:bg-sage-900/20 text-left">
                           <div class="flex items-center gap-3">
                             <div class="w-9 h-9 rounded-lg bg-gradient-to-br from-sage-500 to-sage-600 flex items-center justify-center flex-shrink-0">
                               <CheckCircleIcon class="w-4 h-4 text-white" />
                             </div>
                             <span class="font-semibold text-sage-700 dark:text-sage-400">{t("seller.shop().myShop.quickActions.shopApproved")}</span>
                           </div>
                         </div>
                         )}

                         <a
                           href={shop().slug ? `/shops/${shop().slug}` : "/"}
                           target="_blank"
                           rel="noopener noreferrer"
                         >
                           <button class="w-full p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-terracotta-500 dark:hover:border-terracotta-500 hover:bg-terracotta-50 dark:hover:bg-terracotta-900/20 transition-all group text-left">
                             <div class="flex items-center gap-3">
                               <div class="w-9 h-9 rounded-lg bg-gradient-to-br from-sage-500 to-sage-600 flex items-center justify-center flex-shrink-0">
                                 <EyeIcon class="w-4 h-4 text-white" />
                               </div>
                               <span class="font-semibold text-gray-900 dark:text-gray-100 group-hover:text-terracotta-600 dark:group-hover:text-terracotta-400 transition-colors">{t("seller.shop().myShop.quickActions.viewPublicPage")}</span>
                             </div>
                           </button>
                         </a>
                       </div>
                     </div>
                </div>
                );
              }}
            </Show>
          </Loading>
        </div>
      </div>
    </SafeErrorBoundary>
  );
}
