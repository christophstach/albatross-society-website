import { fileURLToPath } from "node:url";
import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [solid()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "cloudflare:workers": fileURLToPath(
        new URL("./src/server/cloudflare-workers.mock.ts", import.meta.url),
      ),
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          isolate: false,
          restoreMocks: true,
          unstubEnvs: true,
          unstubGlobals: true,
          include: ["src/**/*.{test,spec}.{ts,tsx}"],
          exclude: ["src/**/*.integration.{test,spec}.{ts,tsx}"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration-node",
          environment: "node",
          // Each file gets its own modules, which `vi.mock` needs. `vmThreads` is chosen for speed.
          pool: "vmThreads",
          include: ["src/**/*.integration.{test,spec}.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration-dom",
          environment: "jsdom",
          isolate: false,
          include: ["src/**/*.integration.{test,spec}.tsx"],
          setupFiles: ["./src/dom-test-setup.ts"],
          restoreMocks: true,
          unstubEnvs: true,
          unstubGlobals: true,
        },
      },
    ],
  },
});
