import type { StartServerRenderSetup } from "@solidjs/vite-plugin";
import App from "./App";
import { createAppRouter } from "./router";

const serverRenderSetup: StartServerRenderSetup = async (event) => {
  const url = new URL(event.request.url);
  const router = createAppRouter(`${url.pathname}${url.search}${url.hash}`);
  await router.load();
  return () => <App router={router} />;
};

export default serverRenderSetup;
