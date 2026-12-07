import { refreshQueryKeys } from "~/lib/api/refresh-query-keys";
import { listHomeCampaigns, listOffersCampaigns } from "~/lib/public-shops/home-campaigns";
import { getSellerAnalyticsOverview } from "~/lib/api/endpoints/seller/analytics.api";
import { getSellerArticles, getSellerArticle } from "~/lib/api/endpoints/seller/articles.api";
import { getSellerCampaigns, getSellerCampaign } from "~/lib/api/endpoints/seller/campaigns.api";
import { listShopArticles, listShopCampaigns, getShopCampaignHighlights, getArticleDetail, getCampaignDetail, getPublicShopBySlug } from "~/lib/api/endpoints/public/shops.api";
import { getShopArticles, getShopCampaigns, getShopCampaignHighlights as getMappedHighlights, getShopBySlug } from "~/lib/public-shops/public-shop.service";

export function refreshContentCaches(kind: "article" | "campaign") {
  const keys = kind === "article"
    ? [getSellerArticles.key, getSellerArticle.key, listShopArticles.key, getArticleDetail.key, getShopArticles.key]
    : [getSellerCampaigns.key, getSellerCampaign.key, listShopCampaigns.key, getCampaignDetail.key, getShopCampaignHighlights.key, getShopCampaigns.key, getMappedHighlights.key, listHomeCampaigns.key, listOffersCampaigns.key];
  return refreshQueryKeys([...keys, getSellerAnalyticsOverview.key, getPublicShopBySlug.key, getShopBySlug.key]);
}
