// Plain values and checks shared by forms, schemas and the server. Safe for any page's bundle.
export const LOCALES = ["en", "zh-Hans", "zh-Hant"] as const;

export const MAX_NAME_LENGTH = 120;
export const MAX_EMAIL_LENGTH = 200;
export const MAX_MESSAGE_LENGTH = 4000;
export const MAX_GROUP_SIZE_LENGTH = 80;
export const MAX_PREFERRED_SEASON_LENGTH = 120;
export const MAX_ADMIN_NOTES_LENGTH = 4000;
/** Faster submissions are treated as automated. */
export const MIN_FORM_ELAPSED_MS = 3000;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const MIN_SLUG_LENGTH = 2;
export const MAX_SLUG_LENGTH = 80;
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const MEDIA_KEY_PATTERN = /^[a-z0-9][a-z0-9._-]{0,120}\.(webp|jpg|jpeg|png|avif)$/;

export function isValidMediaKey(key: string): boolean {
  if (key.includes("..") || key.includes("/") || key.includes("\\")) {
    return false;
  }
  return MEDIA_KEY_PATTERN.test(key);
}

const MAX_IMAGE_URL_LENGTH = 2048;

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_IMAGE_URL_LENGTH) {
    return false;
  }

  // Disallow whitespace or ASCII control characters
  for (let i = 0; i < trimmed.length; i += 1) {
    const code = trimmed.codePointAt(i) ?? 0;
    if (code <= 0x20 || code === 0x7f) {
      return false;
    }
  }

  if (trimmed.startsWith("/images/") || trimmed.startsWith("/api/media/")) {
    if (trimmed.includes("..") || trimmed.includes("\\")) {
      return false;
    }
    return (
      trimmed.length > (trimmed.startsWith("/images/") ? "/images/".length : "/api/media/".length)
    );
  }

  if (trimmed.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === "https:" && parsed.hostname.length > 0;
    } catch {
      return false;
    }
  }

  return false;
}
