/// <reference types="vite/client" />
/// <reference types="@solidjs/vite-plugin/virtual-modules" />
/// <reference types="@solidjs/vite-plugin/boundary-modules" />

import type {
  D1Database as CloudflareD1Database,
  D1Result as CloudflareD1Result,
} from "@cloudflare/workers-types";
import type { Journey } from "./content/journeys";

declare module "@solidjs/web" {
  interface RequestEventLocals {
    publicJourneys?: readonly Journey[];
    cspNonce?: string;
  }
}

declare global {
  type D1Database = CloudflareD1Database;
  type D1Result<T = Record<string, unknown>> = CloudflareD1Result<T>;

  interface ImportMetaEnv {
    readonly VITE_DEPLOY_STAGE?: string;
    readonly VITE_SITE_URL?: string;
    readonly VITE_SITE_NAME?: string;
  }

  interface ImportMeta {
    readonly env: ImportMetaEnv;
  }
}
