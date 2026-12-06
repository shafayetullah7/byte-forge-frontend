import { defineConfig } from "vite";
import solid from "@solidjs/vite-plugin";
import { fileRoutes } from "filesystem-routing/vite";

export default defineConfig({
  plugins: [
    solid({
      start: { middleware: "./config/middleware.ts", nodeServer: true, clientSetup: "./src/client-setup.ts", serverSetup: "./src/server-setup.ts" },
      serverFunctions: { serverSetup: "./src/server-functions-setup.ts" },
      ssr: true,
      extensions: [".jsx", ".tsx"],
    }),
    fileRoutes({ types: true }),
  ],
});
