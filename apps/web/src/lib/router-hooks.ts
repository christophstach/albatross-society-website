import { useLocation, useNavigate, useParams, useRouter } from "@tanstack/solid-router";
import type { Accessor } from "solid-js";

export interface OptionalLocation {
  readonly href: string;
  readonly pathname: string;
  readonly searchStr: string;
}

export function useOptionalLocation(): Accessor<OptionalLocation> | undefined {
  const router = useRouter({ warn: false });
  if (!router) {
    return undefined;
  }
  const location = useLocation();
  return () => ({
    href: location().href,
    pathname: location().pathname,
    searchStr: location().searchStr,
  });
}

export function useOptionalParams():
  | Accessor<Readonly<Record<string, string | undefined>>>
  | undefined {
  const router = useRouter({ warn: false });
  if (!router) {
    return undefined;
  }
  const params = useParams({ strict: false });
  return () => params();
}

export function useOptionalNavigate(): ((to: string) => void) | undefined {
  const router = useRouter({ warn: false });
  if (!router) {
    return undefined;
  }
  const navigate = useNavigate();
  return (to: string) => {
    void navigate({ to });
  };
}

// Replace only the shareable selection, leaving private form fields out of the URL.
export function useReplaceSearchParam() {
  const router = useRouter({ warn: false });
  return (key: "faq" | "journey", value: string) => {
    if (!router) return;
    const url = new URL(window.location.href);
    url.searchParams.set(key, value);
    void router.navigate({
      href: url.pathname + url.search + url.hash,
      hashScrollIntoView: false,
      replace: true,
      resetScroll: false,
    });
  };
}
