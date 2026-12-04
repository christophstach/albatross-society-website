import type { R2Bucket } from "@cloudflare/workers-types";

export const MAX_MEDIA_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_MEDIA_MIME_TYPES = [
  "image/webp",
  "image/jpeg",
  "image/png",
  "image/avif",
] as const;

export type AllowedMediaMimeType = (typeof ALLOWED_MEDIA_MIME_TYPES)[number];

const MIME_TO_EXTENSION: Readonly<Record<AllowedMediaMimeType, string>> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/avif": "avif",
};

const EXTENSION_TO_MIME: Readonly<Record<string, AllowedMediaMimeType>> = {
  webp: "image/webp",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  avif: "image/avif",
};

const MEDIA_KEY_PATTERN = /^[a-z0-9][a-z0-9._-]{0,120}\.(webp|jpg|jpeg|png|avif)$/;

export interface MediaAsset {
  readonly key: string;
  readonly url: string;
  readonly contentType: string;
  readonly size: number;
  readonly uploadedAt: string;
  readonly originalName?: string;
}

export interface MediaObjectResult {
  readonly key: string;
  readonly body: ArrayBuffer | ReadableStream;
  readonly contentType: string;
  readonly size: number;
  readonly etag: string;
}

export type UploadMediaResult =
  | { readonly ok: true; readonly asset: MediaAsset }
  | { readonly ok: false; readonly error: string; readonly status: 400 | 413 };

export interface UploadMediaOptions {
  readonly filename?: string;
  readonly now?: Date;
}

interface StoredMediaEntry {
  readonly key: string;
  readonly bytes: ArrayBuffer;
  readonly contentType: AllowedMediaMimeType;
  readonly size: number;
  readonly uploadedAt: string;
  readonly etag: string;
  readonly originalName?: string;
}

const inMemoryMediaStore = new Map<string, StoredMediaEntry>();

export function resetInMemoryMediaStore(): void {
  inMemoryMediaStore.clear();
}

export function isAllowedMediaMimeType(value: string): value is AllowedMediaMimeType {
  return Object.hasOwn(MIME_TO_EXTENSION, value);
}

export function isValidMediaKey(key: string): boolean {
  if (key.includes("..") || key.includes("/") || key.includes("\\")) {
    return false;
  }
  return MEDIA_KEY_PATTERN.test(key);
}

export function getMediaPublicUrl(key: string): string {
  return `/api/media/${key}`;
}

function inferContentTypeFromKey(key: string): AllowedMediaMimeType {
  const ext = key.slice(key.lastIndexOf(".") + 1).toLowerCase();
  return EXTENSION_TO_MIME[ext] ?? "image/webp";
}

function sanitizeFilenameBase(filename: string | undefined): string {
  if (!filename) {
    return "image";
  }

  const withoutPath = filename.split(/[/\\]/).pop() ?? filename;
  const withoutExt = withoutPath.replace(/\.[^.]+$/, "");
  const normalized = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  return normalized.length > 0 ? normalized : "image";
}

function generateMediaKey(
  contentType: AllowedMediaMimeType,
  filename?: string,
  now = new Date(),
): string {
  const ext = MIME_TO_EXTENSION[contentType];
  const base = sanitizeFilenameBase(filename);
  const stamp = now.getTime().toString(36);
  const random = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  const key = `${base}-${stamp}-${random}.${ext}`;
  return key;
}

async function computeSimpleEtag(bytes: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest("SHA-256", bytes);
  const hashBytes = new Uint8Array(hashBuffer).slice(0, 16);
  let hex = "";
  for (const byte of hashBytes) {
    hex += byte.toString(16).padStart(2, "0");
  }
  return `"${hex}"`;
}

export async function uploadMedia(
  bucket: R2Bucket | undefined,
  file: File | Blob,
  options: UploadMediaOptions = {},
): Promise<UploadMediaResult> {
  const rawType = file.type.trim().toLowerCase();
  if (!isAllowedMediaMimeType(rawType)) {
    return {
      ok: false,
      error: "Unsupported file type. Allowed formats: WebP, JPEG, PNG, and AVIF.",
      status: 400,
    };
  }

  if (file.size <= 0) {
    return {
      ok: false,
      error: "Uploaded file is empty.",
      status: 400,
    };
  }

  if (file.size > MAX_MEDIA_FILE_SIZE) {
    return {
      ok: false,
      error: "File exceeds the 10 MB maximum upload size.",
      status: 413,
    };
  }

  const originalName =
    options.filename?.trim() ||
    ("name" in file && typeof file.name === "string" ? file.name.trim() : undefined) ||
    undefined;
  const now = options.now ?? new Date();
  const uploadedAt = now.toISOString();
  const key = generateMediaKey(rawType, originalName, now);
  const bytes = await file.arrayBuffer();

  if (bytes.byteLength <= 0) {
    return {
      ok: false,
      error: "Uploaded file is empty.",
      status: 400,
    };
  }

  if (bytes.byteLength > MAX_MEDIA_FILE_SIZE) {
    return {
      ok: false,
      error: "File exceeds the 10 MB maximum upload size.",
      status: 413,
    };
  }

  const customMetadata: Record<string, string> = {
    uploadedAt,
    ...(originalName ? { originalName } : {}),
  };

  if (bucket) {
    await bucket.put(key, bytes, {
      httpMetadata: {
        contentType: rawType,
        cacheControl: "public, max-age=31536000, immutable",
      },
      customMetadata,
    });
  } else {
    const etag = await computeSimpleEtag(bytes);
    inMemoryMediaStore.set(key, {
      key,
      bytes,
      contentType: rawType,
      size: bytes.byteLength,
      uploadedAt,
      etag,
      ...(originalName ? { originalName } : {}),
    });
  }

  return {
    ok: true,
    asset: {
      key,
      url: getMediaPublicUrl(key),
      contentType: rawType,
      size: bytes.byteLength,
      uploadedAt,
      ...(originalName ? { originalName } : {}),
    },
  };
}

function toInMemoryAsset(entry: StoredMediaEntry): MediaAsset {
  const base: MediaAsset = {
    key: entry.key,
    url: getMediaPublicUrl(entry.key),
    contentType: entry.contentType,
    size: entry.size,
    uploadedAt: entry.uploadedAt,
  };
  if (entry.originalName) {
    return { ...base, originalName: entry.originalName };
  }
  return base;
}

async function collectR2Assets(
  bucket: R2Bucket,
  cursor: string | undefined,
  acc: MediaAsset[],
): Promise<readonly MediaAsset[]> {
  const page = await bucket.list({
    cursor,
    limit: 1000,
    include: ["httpMetadata", "customMetadata"],
  });

  for (const obj of page.objects) {
    if (!isValidMediaKey(obj.key)) {
      continue;
    }

    const contentType = obj.httpMetadata?.contentType ?? inferContentTypeFromKey(obj.key);
    const uploadedAt =
      obj.customMetadata?.uploadedAt ??
      (obj.uploaded instanceof Date
        ? obj.uploaded.toISOString()
        : new Date(obj.uploaded).toISOString());
    const originalName = obj.customMetadata?.originalName;

    acc.push({
      key: obj.key,
      url: getMediaPublicUrl(obj.key),
      contentType,
      size: obj.size,
      uploadedAt,
      ...(originalName ? { originalName } : {}),
    });
  }

  if (page.truncated && "cursor" in page && page.cursor) {
    return collectR2Assets(bucket, page.cursor, acc);
  }

  return acc.toSorted((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

export async function listMedia(bucket: R2Bucket | undefined): Promise<readonly MediaAsset[]> {
  if (!bucket) {
    return [...inMemoryMediaStore.values()]
      .toSorted((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
      .map(toInMemoryAsset);
  }

  return collectR2Assets(bucket, undefined, []);
}

export async function getMediaObject(
  bucket: R2Bucket | undefined,
  key: string,
): Promise<MediaObjectResult | undefined> {
  if (!isValidMediaKey(key)) {
    return undefined;
  }

  if (!bucket) {
    const entry = inMemoryMediaStore.get(key);
    if (!entry) {
      return undefined;
    }

    return {
      key: entry.key,
      body: entry.bytes,
      contentType: entry.contentType,
      size: entry.size,
      etag: entry.etag,
    };
  }

  const object = await bucket.get(key);
  if (!object) {
    return undefined;
  }

  const contentType = object.httpMetadata?.contentType ?? inferContentTypeFromKey(key);
  const etag = object.httpEtag || (object.etag ? `"${object.etag}"` : `"${key}"`);

  return {
    key: object.key,
    body: object.body as unknown as ReadableStream,
    contentType,
    size: object.size,
    etag,
  };
}

export async function deleteMedia(bucket: R2Bucket | undefined, key: string): Promise<boolean> {
  if (!isValidMediaKey(key)) {
    return false;
  }

  if (!bucket) {
    return inMemoryMediaStore.delete(key);
  }

  if ("head" in bucket && typeof bucket.head === "function") {
    const existing = await bucket.head(key);
    if (!existing) {
      return false;
    }
  }

  await bucket.delete(key);
  return true;
}

export const ALLOWED_IMAGE_WIDTHS = [400, 640, 800, 960, 1200, 1600, 1920] as const;
export const DEFAULT_IMAGE_QUALITY = 82;
export const MIN_IMAGE_QUALITY = 60;
export const MAX_IMAGE_QUALITY = 90;

export type TransformedImageFormat = "image/avif" | "image/webp" | "image/jpeg";

export interface ImageTransformParams {
  readonly width?: number;
  readonly quality: number;
  readonly format: TransformedImageFormat;
  readonly negotiatedFormat: boolean;
}

function snapToAllowedWidth(requested: number): number {
  let closest: number = ALLOWED_IMAGE_WIDTHS[0];
  let bestDiff = Math.abs(requested - closest);

  for (const candidate of ALLOWED_IMAGE_WIDTHS) {
    const diff = Math.abs(requested - candidate);
    if (diff < bestDiff) {
      closest = candidate;
      bestDiff = diff;
    }
  }

  return closest;
}

function negotiateImageFormat(acceptHeader: string | null): TransformedImageFormat {
  const accept = (acceptHeader ?? "").toLowerCase();
  if (accept.includes("image/avif")) {
    return "image/avif";
  }
  if (accept.includes("image/webp")) {
    return "image/webp";
  }
  return "image/jpeg";
}

export function parseImageTransformParams(
  url: URL,
  acceptHeader: string | null,
): ImageTransformParams | null {
  const rawWidth = url.searchParams.get("w")?.trim();
  const rawQuality = url.searchParams.get("q")?.trim();
  const rawFormat = url.searchParams.get("f")?.trim().toLowerCase();

  if (!rawWidth && !rawQuality && !rawFormat) {
    return null;
  }

  let width: number | undefined;
  if (rawWidth) {
    const parsed = Number.parseInt(rawWidth, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      width = snapToAllowedWidth(parsed);
    }
  }

  let quality = DEFAULT_IMAGE_QUALITY;
  if (rawQuality) {
    const parsed = Number.parseInt(rawQuality, 10);
    if (Number.isFinite(parsed)) {
      quality = Math.min(MAX_IMAGE_QUALITY, Math.max(MIN_IMAGE_QUALITY, parsed));
    }
  }

  let format: TransformedImageFormat;
  let negotiatedFormat = false;
  if (rawFormat === "avif") {
    format = "image/avif";
  } else if (rawFormat === "webp") {
    format = "image/webp";
  } else if (rawFormat === "jpeg" || rawFormat === "jpg") {
    format = "image/jpeg";
  } else {
    format = negotiateImageFormat(acceptHeader);
    negotiatedFormat = true;
  }

  if (width === undefined && !rawQuality && !rawFormat) {
    return null;
  }

  return {
    ...(width !== undefined ? { width } : {}),
    quality,
    format,
    negotiatedFormat,
  };
}

export function buildTransformedEtag(baseEtag: string, params: ImageTransformParams): string {
  const stripped = baseEtag.replace(/^W\//, "").replace(/^"+|"+$/g, "");
  const formatTag = params.format.slice("image/".length);
  const widthTag = params.width !== undefined ? `w${params.width}` : "orig";
  return `"${stripped}-${widthTag}-q${params.quality}-${formatTag}"`;
}
