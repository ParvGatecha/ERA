import { ApiError } from "./api-error.ts";

export type AllowedImageMime = "image/jpeg" | "image/png" | "image/webp";

export interface ImageDimensions {
  width: number;
  height: number;
}

export interface ValidatedImageUpload {
  buffer: Buffer;
  mimeType: AllowedImageMime;
  extension: "jpg" | "png" | "webp";
  sizeBytes: number;
  width: number;
  height: number;
  originalName: string;
}

const MAX_ORIGINAL_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB
const MIN_ORIGINAL_DIMENSION = 256;
const MIN_AVATAR_DIMENSION = 64;
const MAX_DIMENSION = 8192;

/**
 * Inspects file magic bytes (header signature) rather than trusting client MIME or filename.
 */
export function detectMagicImageMime(buf: Buffer): AllowedImageMime | null {
  if (buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

function parsePngDimensions(buf: Buffer): ImageDimensions | null {
  if (buf.length < 24) return null;
  if (buf.subarray(12, 16).toString("ascii") !== "IHDR") return null;
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  if (width <= 0 || height <= 0) return null;
  return { width, height };
}

function parseJpegDimensions(buf: Buffer): ImageDimensions | null {
  let offset = 2;
  while (offset + 4 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buf[offset + 1];
    // Standalone markers without length
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    if (offset + 4 >= buf.length) break;
    const segmentLength = buf.readUInt16BE(offset + 2);
    if (segmentLength < 2) break;

    const isSofMarker =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);

    if (isSofMarker && offset + 9 < buf.length) {
      const height = buf.readUInt16BE(offset + 5);
      const width = buf.readUInt16BE(offset + 7);
      if (width > 0 && height > 0) {
        return { width, height };
      }
      return null;
    }

    offset += 2 + segmentLength;
  }
  return null;
}

function parseWebpDimensions(buf: Buffer): ImageDimensions | null {
  if (buf.length < 30) return null;
  const chunk = buf.subarray(12, 16).toString("ascii");

  if (chunk === "VP8X" && buf.length >= 30) {
    const width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
    const height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    return width > 0 && height > 0 ? { width, height } : null;
  }

  if (chunk === "VP8 " && buf.length >= 30) {
    const width = buf.readUInt16LE(26) & 0x3fff;
    const height = buf.readUInt16LE(28) & 0x3fff;
    return width > 0 && height > 0 ? { width, height } : null;
  }

  if (chunk === "VP8L" && buf.length >= 25) {
    const bits = buf.readUInt32LE(21);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    return width > 0 && height > 0 ? { width, height } : null;
  }

  return null;
}

export function extractImageDimensions(
  buf: Buffer,
  mimeType: AllowedImageMime
): ImageDimensions | null {
  if (mimeType === "image/png") return parsePngDimensions(buf);
  if (mimeType === "image/jpeg") return parseJpegDimensions(buf);
  return parseWebpDimensions(buf);
}

function mimeToExtension(mime: AllowedImageMime): "jpg" | "png" | "webp" {
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/png") return "png";
  return "webp";
}

export function validateImageBuffer(
  buffer: Buffer,
  originalName: string,
  kind: "original" | "avatar" = "original"
): ValidatedImageUpload {
  const maxBytes = kind === "avatar" ? MAX_AVATAR_BYTES : MAX_ORIGINAL_BYTES;
  const maxMb = kind === "avatar" ? 5 : 15;
  const minDim =
    kind === "avatar" ? MIN_AVATAR_DIMENSION : MIN_ORIGINAL_DIMENSION;

  if (buffer.length === 0) {
    throw new ApiError(400, "EMPTY_FILE", "Uploaded file is empty.");
  }

  if (buffer.length > maxBytes) {
    throw new ApiError(
      413,
      "FILE_TOO_LARGE",
      `File exceeds the ${maxMb} MB server upload limit.`
    );
  }

  const detectedMime = detectMagicImageMime(buffer);
  if (!detectedMime) {
    throw new ApiError(
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "Invalid image binary signature. Only genuine JPG, PNG, and WEBP images are allowed."
    );
  }

  const dims = extractImageDimensions(buffer, detectedMime);
  if (!dims) {
    throw new ApiError(
      422,
      "INVALID_IMAGE_DIMENSIONS",
      "Could not read valid image dimensions from the uploaded photograph."
    );
  }

  if (dims.width < minDim || dims.height < minDim) {
    throw new ApiError(
      422,
      "IMAGE_TOO_SMALL",
      `Image resolution (${dims.width}×${dims.height}px) is too small. Minimum size is ${minDim}×${minDim}px for clear facial identity retention.`
    );
  }

  if (dims.width > MAX_DIMENSION || dims.height > MAX_DIMENSION) {
    throw new ApiError(
      422,
      "IMAGE_DIMENSIONS_TOO_LARGE",
      `Image dimensions (${dims.width}×${dims.height}px) exceed the ${MAX_DIMENSION}px limit.`
    );
  }

  return {
    buffer,
    mimeType: detectedMime,
    extension: mimeToExtension(detectedMime),
    sizeBytes: buffer.length,
    width: dims.width,
    height: dims.height,
    originalName: originalName.slice(0, 180),
  };
}

export async function validateImageUpload(
  fileEntry: FormDataEntryValue | null,
  kind: "original" | "avatar" = "original"
): Promise<ValidatedImageUpload> {
  if (!(fileEntry instanceof File)) {
    throw new ApiError(
      400,
      "MISSING_IMAGE",
      "A valid JPG, PNG, or WEBP image file is required."
    );
  }

  const maxBytes = kind === "avatar" ? MAX_AVATAR_BYTES : MAX_ORIGINAL_BYTES;
  const maxMb = kind === "avatar" ? 5 : 15;

  if (fileEntry.size > maxBytes) {
    throw new ApiError(
      413,
      "FILE_TOO_LARGE",
      `File exceeds the ${maxMb} MB server upload limit.`
    );
  }

  const buffer = Buffer.from(await fileEntry.arrayBuffer());
  return validateImageBuffer(buffer, fileEntry.name, kind);
}
