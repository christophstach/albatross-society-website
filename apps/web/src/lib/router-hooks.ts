import { useLocation, useNavigate, useParams, useRouter } from "@tanstack/solid-router";
import type { Accessor } from "solid-js";

export interface OptionalLocation {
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
