import { RouterProvider } from "@tanstack/solid-router";
import { createAppRouter, type AppRouter } from "./router";
import "./styles/index.css";

let browserRouter: AppRouter | undefined;

function getBrowserRouter(): AppRouter {
  browserRouter ??= createAppRouter();
  return browserRouter;
}

export interface AppProps {
  readonly router?: AppRouter;
}

export default function App(props: AppProps) {
  return <RouterProvider router={props.router ?? getBrowserRouter()} />;
}
