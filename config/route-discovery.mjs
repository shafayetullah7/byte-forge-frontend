import { routePathFromFile } from "filesystem-routing";

// The route directory also contains colocated implementation modules.
// Keep the existing top-level component showcase, but never expose helpers as pages.
export const routeDiscoveryOptions = {
  dir: "src/routes",
  extensions: ["js", "jsx", "ts", "tsx"],
  httpMethods: ["GET", "HEAD"],
  /** @param {string} routeFile */
  toPath(routeFile) {
    const normalized = "/" + routeFile.replaceAll("\\", "/").replace(/^\/+/, "");
    const segments = normalized.split("/").filter(Boolean);
    if (segments.length > 1 &&
        segments.slice(0, -1).some(segment =>
          ["components", "_components", "hooks", "utils", "__tests__"].includes(segment)
        ) &&
        normalized !== "/components/(components)") return undefined;
    if (/\/(?:Step[1-7][A-Za-z]+|StepIndicator|filter-section|plant-card|mock-data)$/.test(normalized)) return undefined;
    return routePathFromFile(normalized);
  },
};
