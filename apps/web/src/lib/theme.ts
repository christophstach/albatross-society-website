import { isServer } from "@solidjs/web";
import { createEffect, createSignal, type Accessor } from "solid-js";

export type ThemePreference = "system" | "light" | "dark";

export const THEME_STORAGE_KEY = "albatross-theme";

const THEME_CYCLE_ORDER: readonly ThemePreference[] = ["system", "light", "dark"];

const [themeSignal, setThemeSignal] = createSignal<ThemePreference>("system");
let initializedOnClient = false;

function isStoredTheme(value: string | null): value is "light" | "dark" {
  return value === "light" || value === "dark";
}

function readStoredTheme(): ThemePreference {
  if (isServer || typeof window === "undefined") {
    return "system";
  }

  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isStoredTheme(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }

  if (typeof document !== "undefined") {
    const attr = document.documentElement.dataset.theme ?? null;
    if (isStoredTheme(attr)) {
      return attr;
    }
  }

  return "system";
}

const THEME_COLORS: Record<"light" | "dark", string> = {
  light: "#f7f4ee",
  dark: "#0d1612",
};

function syncThemeColorMeta(preference: ThemePreference): void {
  if (isServer || typeof document === "undefined" || !document.head) {
    return;
  }

  const existing = document.head.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"][data-theme-override="true"]',
  );

  if (preference === "system") {
    existing?.remove();
    return;
  }

  const meta = existing ?? document.createElement("meta");
  meta.name = "theme-color";
  meta.dataset.themeOverride = "true";
  meta.content = THEME_COLORS[preference];
  if (!existing) {
    document.head.prepend(meta);
  }
}

function applyThemeToDocument(preference: ThemePreference): void {
  if (isServer || typeof document === "undefined") {
    return;
  }

  if (preference === "system") {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = preference;
  }

  syncThemeColorMeta(preference);
}

function persistThemePreference(preference: ThemePreference): void {
  if (isServer || typeof window === "undefined") {
    return;
  }

  try {
    if (preference === "system") {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
    } else {
      window.localStorage.setItem(THEME_STORAGE_KEY, preference);
    }
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
}

function setTheme(preference: ThemePreference): void {
  setThemeSignal(preference);
  applyThemeToDocument(preference);
  persistThemePreference(preference);
}

function cycleTheme(): void {
  const current = themeSignal();
  const nextIndex = (THEME_CYCLE_ORDER.indexOf(current) + 1) % THEME_CYCLE_ORDER.length;
  setTheme(THEME_CYCLE_ORDER[nextIndex] ?? "system");
}

export interface UseThemeResult {
  readonly theme: Accessor<ThemePreference>;
  readonly setTheme: (preference: ThemePreference) => void;
  readonly cycleTheme: () => void;
}

export function useTheme(): UseThemeResult {
  createEffect(
    () => (isServer ? null : true),
    (isClient) => {
      if (!isClient || initializedOnClient) {
        return;
      }

      initializedOnClient = true;
      const stored = readStoredTheme();
      setThemeSignal(stored);
      applyThemeToDocument(stored);
    },
  );

  return {
    theme: themeSignal,
    setTheme,
    cycleTheme,
  };
}
