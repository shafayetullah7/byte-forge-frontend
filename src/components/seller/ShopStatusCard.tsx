import { useI18n } from "~/i18n";
import { getShopSlugPrefix } from "~/lib/seo/meta";

interface StatusConfig {
  color: "default" | "forest" | "sage" | "terracotta" | "cream";
  label: string;
  description: string;
}

interface ShopStatusCardProps {
  shopName: string;
  bengaliName: string;
  status: string;
  slug: string;
  statusConfig: StatusConfig;
}

export default function ShopStatusCard(props: ShopStatusCardProps) {
  const { t } = useI18n();
  
  const statusColors: Record<string, string> = {
    default: "from-gray-400 to-gray-500",
    forest: "from-forest-500 to-forest-600",
    sage: "from-sage-400 to-sage-500",
    terracotta: "from-terracotta-500 to-terracotta-600",
    cream: "from-cream-300 to-cream-400",
  };

  const bgColors: Record<string, string> = {
    default: "bg-gray-50 dark:bg-gray-900/50",
    forest: "bg-forest-50 dark:bg-forest-900/30",
    sage: "bg-sage-50 dark:bg-sage-900/30",
    terracotta: "bg-terracotta-50 dark:bg-terracotta-900/30",
    cream: "bg-cream-50 dark:bg-cream-900/30",
  };

  const statusIcons: Record<string, string> = {
    default: "M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
    forest: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
    sage: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
    terracotta: "M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
    cream: "M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  };

  const gradientColor = () => statusColors[props.statusConfig.color] || statusColors.default;
  const bgColor = () => bgColors[props.statusConfig.color] || bgColors.default;
  const statusIcon = () => statusIcons[props.statusConfig.color] || statusIcons.default;

  return (
    <div class={[bgColor(), "rounded-2xl p-6 sm:p-8 mb-8 border border-gray-200 dark:border-gray-700"]}>
      <div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
        <div class="flex-1">
          {/* Shop Names */}
          <div class="mb-3">
            <h2 class="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1 truncate max-w-full">
              {props.shopName || t("seller.shop.myShop.noShopYet.title")}
            </h2>
            {props.bengaliName && (
              <p class="text-lg text-gray-600 dark:text-gray-400 truncate max-w-full" dir="auto">
                {props.bengaliName}
              </p>
            )}
          </div>
          
          {/* Shop URL */}
          <div class="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
            <span class="font-mono">{getShopSlugPrefix()}{props.slug}</span>
          </div>
        </div>

        {/* Status Badge - Large & Prominent */}
        <div class="flex flex-col items-start lg:items-end gap-2.5">
          <div class={["inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-gradient-to-r", gradientColor(), "text-white shadow-md"]}>
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d={statusIcon()} />
            </svg>
            <span class="text-base font-bold">{props.statusConfig.label}</span>
          </div>
          <p class="text-sm text-gray-600 dark:text-gray-400 text-right max-w-xs leading-relaxed">
            {props.statusConfig.description}
          </p>
        </div>
      </div>
    </div>
  );
}
