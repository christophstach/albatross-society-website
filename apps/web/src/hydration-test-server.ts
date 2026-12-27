import { setTimeout as pause } from "node:timers/promises";
import {
  createRunnableDevEnvironment,
  createServer,
  isRunnableDevEnvironment,
  type Plugin,
} from "vite";

type ApiFetch = (request: Request) => Promise<Response>;

interface PageHandler {
  readonly default: { fetch(request: Request): Promise<Response> };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** Solid's hydration state, which the inline scripts of the page create. */
function hydrationState(): Record<string, unknown> {
  const state: unknown = globalThis._$HY;
  if (!isRecord(state)) throw new Error("The page has no hydration state.");
  return state;
}

/** Replaces the whole page, and with it every listener on the document. */
function writeDocument(html: string): void {
  document.open();
  // oxlint-disable-next-line typescript/no-deprecated -- Nothing else replaces the listeners too.
  document.write(html);
  document.close();
}

interface BrowserApp {
  getBrowserRouter(): { readonly history: { destroy(): void } };
}

/** Styles and hot reloading need a real browser, and neither affects the markup. */
const withoutBrowserOnlyModules: Plugin = {
  name: "without-browser-only-modules",
  enforce: "pre",
  applyToEnvironment: ({ name }) => name === "browser",
  resolveId: (id) =>
    /\.css$|\/@vite\/client$|\/client\/client\.mjs$/.test(id) ? "\0stub" : undefined,
  load: (id) => (id === "\0stub" ? "export const createHotContext = () => undefined;" : undefined),
};

/**
 * Compiles the website as it is compiled for the Worker and for browsers. The usual test setup
 * compiles components without hydration, so it can't show whether both sides render the same.
 */
export async function startHydrationServer() {
  const server = await createServer({
    configFile: "vite.config.ts",
    // Solid reports hydration mismatches only in development.
    mode: "development",
    appType: "custom",
    logLevel: "error",
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    plugins: [withoutBrowserOnlyModules],
    environments: {
      browser: {
        consumer: "client",
        // Bundled once. Compiling each library file by itself takes far longer.
        optimizeDeps: {
          noDiscovery: true,
          include: ["solid-js", "@solidjs/web", "effect/Schema"],
        },
        resolve: { noExternal: true, conditions: ["browser", "development", "module", "import"] },
        dev: {
          moduleRunnerTransform: true,
          createEnvironment: (name, config) =>
            createRunnableDevEnvironment(name, config, { hot: false }),
        },
      },
    },
  });
  const { ssr, browser } = server.environments;
  if (!ssr || !browser || !isRunnableDevEnvironment(ssr) || !isRunnableDevEnvironment(browser)) {
    throw new Error("The website can't be run in this process.");
  }
  const { runner } = browser;
  const handler = await ssr.runner.import<PageHandler>("virtual:solid-ssr-handler");

  return {
    /** The complete response of the website Worker, including its middleware. */
    request(path: string, api: ApiFetch): Promise<Response> {
      const request = new Request("http://localhost:3000" + path);
      const env = { SITE_URL: "http://localhost:3000", API: { fetch: api } };
      return handler.default.fetch(Object.assign(request, { runtime: { cloudflare: { env } } }));
    },
    /** Opens the HTML in this window and runs the browser scripts. */
    async hydrate(path: string, html: string, beforeScripts?: () => void): Promise<() => void> {
      window.history.replaceState(null, "", path);
      writeDocument(html);
      beforeScripts?.();
      // jsdom doesn't run scripts, but the browser scripts need the state in the inline ones.
      for (const { type, textContent } of document.scripts) {
        // oxlint-disable-next-line no-eval -- The script comes from our own server.
        if (!type && textContent.includes("_$HY")) globalThis.eval(textContent);
      }
      runner.clearCache();
      const modules: Record<string, unknown> = {};
      for (const [name, assets] of Object.entries(hydrationState()["r"] ?? {})) {
        if (!name.endsWith("_assets") || !isRecord(assets)) continue;
        for (const [key, url] of Object.entries(assets)) {
          // oxlint-disable-next-line no-await-in-loop -- The modules share one graph.
          modules[key] = await runner.import(String(url));
        }
      }
      // Solid would import these addresses itself, which only a browser can.
      Object.assign(hydrationState(), { modules });
      await runner.import("virtual:solid-ssr-entry-client.tsx");
      // Solid sets this after it has compared the markup of both sides.
      for (let tries = 0; hydrationState()["done"] !== true; tries += 1) {
        if (tries === 200) throw new Error("Hydration did not finish.");
        // oxlint-disable-next-line no-await-in-loop -- Waits for Solid.
        await pause(10);
      }
      const { getBrowserRouter } = await runner.import<BrowserApp>("/src/App.tsx");
      return () => {
        getBrowserRouter().history.destroy();
        writeDocument("<!doctype html><html><head></head><body></body></html>");
        Reflect.deleteProperty(globalThis, "_$HY");
      };
    },
    close: () => server.close(),
  };
}
