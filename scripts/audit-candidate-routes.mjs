import { PageFileSystemRouter, buildRouteTree, stripRouteGroups } from "filesystem-routing";
import { relative } from "node:path";

import { routeDiscoveryOptions as config } from "../config/route-discovery.mjs";
const routes = await new PageFileSystemRouter(config).getRoutes();
const handlerRoutes = await new PageFileSystemRouter({ ...config, httpMethods: true }).getRoutes();

const sourcePath = (entry) => entry.$component?.src ?? entry.$GET?.src ?? "";
const describe = (entry) => ({
  path: entry.path,
  url: stripRouteGroups(entry.path),
  source: sourcePath(entry) ? relative(process.cwd(), sourcePath(entry)) : null,
  page: entry.page === true,
  methods: Object.keys(entry).filter(key => /^\$(GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS)$/.test(key)),
});

const pages = routes.filter(entry => entry.page === true);
const tree = buildRouteTree(pages);
const expected = [
  "/", "/about", "/cart", "/checkout", "/checkout/confirmation", "/find",
  "/help", "/help/cod", "/help/shipping-and-returns", "/legal/privacy", "/legal/terms",
  "/offers", "/plants", "/plants/:slug", "/shops", "/shops/:slug",
  "/shops/:slug/products", "/shops/:slug/reviews", "/shops/:slug/articles",
  "/shops/:slug/articles/:articleSlug", "/shops/:slug/campaigns",
  "/shops/:slug/campaigns/:campaignSlug", "/login",
  "/app", "/app/addresses", "/app/addresses/new", "/app/addresses/:address_id/edit",
  "/app/orders", "/app/orders/:id", "/app/favorites", "/app/profile", "/app/settings",
  "/app/seller", "/app/seller/setup-shop", "/app/seller/my-shop", "/app/seller/my-shop/storefront",
  "/app/seller/products", "/app/seller/products/plants", "/app/seller/products/plants/new",
  "/app/seller/products/plants/:plantId", "/app/seller/products/plants/:plantId/variants",
  "/app/seller/products/:productId", "/app/seller/orders/:orderId",
  "/app/seller/subscription", "/app/seller/verification", "/dashboard", "/health", "/components", "/colors",
];
const normalize = path => path.replace(/\/$/, "") || "/";
const actual = new Set(pages.map(entry => normalize(stripRouteGroups(entry.path))));
const missing = expected.filter(path => !actual.has(path));
const helpers = pages.map(describe).filter(entry => entry.source !== "src/routes/components/(components).tsx" && (
  /\/(?:components|_components|hooks|utils|__tests__)\//.test(entry.source ?? "") ||
  /\/(?:Step[1-7][A-Za-z]+|StepIndicator|filter-section|plant-card|mock-data)\.[jt]sx?$/.test(entry.source ?? "")
));
const handlers = handlerRoutes.filter(entry => !entry.page).map(describe);
const competingPages = ["/dashboard", "/app/seller/my-shop", "/app/seller/my-shop/storefront"].flatMap(path => {
  const matches = pages.map(describe).filter(entry => normalize(entry.url) === path);
  return matches.length === 1 ? [] : [{ path, matches }];
});
const configuredHandlers = routes.filter(entry => !entry.page).map(describe);
const missingHandlers = ["/robots.txt", "/sitemap.xml"].filter(path =>
  !configuredHandlers.some(entry => entry.url === path && entry.methods.includes("$GET"))
);

console.log(JSON.stringify({
  pages: pages.map(describe),
  tree,
  expectedPaths: expected.length,
  missing,
  helperPages: helpers,
  availableHandlerRoutes: handlers,
  configuredHandlerRoutes: configuredHandlers,
  missingHandlers,
  competingPages,
}, null, 2));
if (missing.length || helpers.length || missingHandlers.length || competingPages.length) {
  console.error("Route discovery contract failed: review missing paths, unintended helper pages and handler configuration.");
  process.exitCode = 1;
}
