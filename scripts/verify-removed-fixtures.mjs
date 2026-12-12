import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const obsolete = /\b(?:MOCK_SIMILAR_PLANTS|MOCK_YOU_MIGHT_LIKE|MOCK_MORE_FROM_SHOP|MOCK_BUNDLE_ITEMS|MOCK_RECENTLY_VIEWED|MOCK_PRODUCT|MOCK_REVIEWS|MOCK_REVIEWS_SUMMARY|MOCK_ORDERS|MOCK_INVENTORY|MOCK_SHOP_ARTICLES|MOCK_SHOP_CAMPAIGNS|MOCK_SHOP_REVIEWS|MOCK_SHOP_LIST|MOCK_SHOP_PRODUCTS|MOCK_COMMUNITY_METRICS|MOCK_SHOP_STATISTICS|MOCK_PRODUCT_STATS|MOCK_ACTIVITY|ACTIVITY_ICON_MAP|getMockShopProfiles|getMockShopProfileBySlug|getMockCampaignHighlights|getMockReviewSummary)\b|mock-shop-(?:articles|campaigns|reviews)\.data/;
const paths = execFileSync("git", ["ls-files", "-z", "--", "src"], { encoding: "utf8" })
  .split("\0").filter(path => /\.[cm]?[jt]sx?$/.test(path));
const references = paths.flatMap(path => readFileSync(path, "utf8").split("\n").flatMap((line, index) =>
  obsolete.test(line) ? [{path, line: index + 1, text: line.trim()}] : []));
console.log(JSON.stringify({ checkedModules: paths.length, references }, null, 2));
if (references.length) {
  console.error("Removed fixtures are still referenced. Review the references before merging.");
  process.exitCode = 1;
}
