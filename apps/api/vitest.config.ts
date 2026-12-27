import { defineConfig } from "vitest/config";

export default defineConfig({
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
          include: ["src/**/*.test.ts"],
          exclude: ["src/**/*.integration.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          environment: "node",
          // Each file gets its own modules, which `vi.mock` needs. `vmThreads` is chosen for speed.
          pool: "vmThreads",
          include: ["src/**/*.integration.test.ts"],
        },
      },
    ],
  },
});
