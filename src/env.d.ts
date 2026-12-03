/// <reference types="vite/client" />
/// <reference types="@solidjs/vite-plugin/virtual-modules" />
/// <reference types="@solidjs/vite-plugin/boundary-modules" />

// Note: `virtual:file-routes` types are generated at the project root
// (`file-routes.d.ts`) by `fileRoutes({ types: true })` in `vite.config.ts`.
// Do not also reference `filesystem-routing/types`, as the generated
// declaration is self-contained.

import type {
  D1Database as CloudflareD1Database,
  D1Result as CloudflareD1Result,
} from "@cloudflare/workers-types";

declare global {
  type D1Database = CloudflareD1Database;
  type D1Result<T = Record<string, unknown>> = CloudflareD1Result<T>;
}
