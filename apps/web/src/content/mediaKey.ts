const MEDIA_KEY_PATTERN = /^[a-z0-9][a-z0-9._-]{0,120}\.(webp|jpg|jpeg|png|avif)$/;
export function isValidMediaKey(key: string): boolean {
  if (key.includes("..") || key.includes("/") || key.includes("\\")) {
    return false;
  }
  return MEDIA_KEY_PATTERN.test(key);
}
