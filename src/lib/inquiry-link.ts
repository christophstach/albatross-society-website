// Only carry an inquiry identifier across sign-in, never a caller-provided redirect URL.
export function inquiryQuery(search: string): string {
  const id = new URLSearchParams(search).get("inquiry");
  return id && /^[a-zA-Z0-9-]{1,64}$/.test(id) ? "?inquiry=" + id : "";
}
