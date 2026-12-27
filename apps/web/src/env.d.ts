/// <reference types="vite/client" />
/// <reference types="@solidjs/vite-plugin/virtual-modules" />
/// <reference types="@solidjs/vite-plugin/boundary-modules" />

import type { AdminUser } from "@albatross/contracts/schemas";
import type { Journey } from "./content/journeys";

declare module "@solidjs/web" {
  interface RequestEventLocals {
    publicJourneys?: readonly Journey[];
    /** Set only for admin pages, after the API confirmed the session. */
    adminUser?: AdminUser;
    cspNonce?: string;
  }
}

declare global {
  interface ImportMetaEnv {
    readonly VITE_DEPLOY_STAGE?: string;
    readonly VITE_SITE_URL?: string;
    readonly VITE_SITE_NAME?: string;
  }

  interface ImportMeta {
    readonly env: ImportMetaEnv;
  }
}
