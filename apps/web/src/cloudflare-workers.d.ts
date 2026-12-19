declare module "cloudflare:workers" {
  export const env: {
    readonly DB?: import("@cloudflare/workers-types").D1Database;
    readonly MEDIA?: import("@cloudflare/workers-types").R2Bucket;
    readonly IMAGES?: import("@cloudflare/workers-types").ImagesBinding;
    readonly INQUIRY_EMAIL?: import("@cloudflare/workers-types").SendEmail;
    readonly ASSETS?: { readonly fetch: (request: Request) => Promise<Response> };
    readonly SITE_URL?: string;
    readonly VITE_SITE_URL?: string;
    readonly VITE_DEPLOY_STAGE?: string;
    readonly ALCHEMY_STAGE?: string;
    readonly CUSTOM_DOMAIN?: string;
    readonly BETTER_AUTH_URL?: string;
    readonly BETTER_AUTH_SECRET?: string;
    readonly GOOGLE_CLIENT_ID?: string;
    readonly GOOGLE_CLIENT_SECRET?: string;
    readonly ADMIN_EMAILS?: string;
    readonly [key: string]: unknown;
  };
}
