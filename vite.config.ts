import { writeFile } from "node:fs/promises";
import { join } from "node:path";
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
      hooks: {
        async compiled({ options }) {
          if (process.env.VITE_DEPLOY_STAGE === "staging") {
            await writeFile(
              join(options.output.publicDir, "robots.txt"),
              "User-agent: *\nDisallow: /\n",
            );
          }
        },
      },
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
