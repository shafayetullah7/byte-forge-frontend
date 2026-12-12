import { ClockIcon } from "~/components/icons";
import { SectionCard } from "~/routes/(protected)/app/seller/(seller-protected)/products/components/shared/SectionCard";
import { useI18n } from "~/i18n";

export default function ProductActivityRoute() {
  const { t } = useI18n();
  return (
    <SectionCard title={t("seller.products.productOverview.activityHistory")} icon={<ClockIcon class="w-4 h-4 text-gray-400" />}>
      <p class="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
        {t("seller.products.productOverview.activityUnavailable")}
      </p>
    </SectionCard>
  );
}
