import { fileURLToPath } from "node:url";
import solid from "@solidjs/vite-plugin";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    tanstackRouter({
      target: "solid",
      autoCodeSplitting: true,
      routesDirectory: "./src/routes",
      generatedRouteTree: "./src/routeTree.gen.ts",
      routeFileIgnorePattern: "\\.(test|spec)\\.tsx?$",
      quoteStyle: "double",
      semicolons: true,
    }),
    solid({
      start: {
        middleware: "./src/middleware.ts",
        serverRenderSetup: "./src/server-render-setup.tsx",
        clientSetup: "./src/client-setup.ts",
      },
      ssr: true,
      extensions: [".jsx", ".tsx"],
    }),
  ],
  environments: {
    ssr: {
      build: {
        rolldownOptions: {
          external: ["cloudflare:workers"],
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
