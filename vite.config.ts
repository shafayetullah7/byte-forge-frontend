import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { fileRoutes } from "filesystem-routing/vite";
import { routeDiscoveryOptions } from "./config/route-discovery.mjs";

export default defineConfig({
  resolve: { alias: { "~": fileURLToPath(new URL("./src", import.meta.url)) } },
  plugins: [
    tailwindcss(),
    solid({
      start: { middleware: "./src/middleware/index.ts", nodeServer: true, clientSetup: "./src/client-setup.ts", serverSetup: "./src/server-setup.ts" },
      serverFunctions: { serverSetup: "./src/server-functions-setup.ts" },
      ssr: true,
      extensions: [".jsx", ".tsx"],
    }),
    fileRoutes({ ...routeDiscoveryOptions, types: true }),
  ],
});
