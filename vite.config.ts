import { fileURLToPath } from "node:url";
import solid from "@solidjs/vite-plugin";
import { fileRoutes } from "filesystem-routing/vite";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    fileRoutes({
      types: true,
      httpMethods: true,
    }),
    solid({
      start: {
        middleware: "./src/middleware.ts",
      },
      ssr: true,
      serverFunctions: true,
      extensions: [".jsx", ".tsx"],
    }),
    nitro({
      serverEntry: false,
      preset: "cloudflare-module",
      compatibilityDate: "2026-12-01",
    }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
