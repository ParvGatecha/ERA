import {
  type AspectRatio,
  ImageGenerationError,
} from "../types.ts";

export type SupportedOutputMime = "image/jpeg" | "image/png" | "image/webp";

/**
 * Infers the image MIME type from binary magic bytes first, then Content-Type.
 */
export function inferImageMimeType(
  buffer: Buffer,
  contentTypeHeader?: string | null
): SupportedOutputMime {
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }

  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  const normalized = (contentTypeHeader || "").toLowerCase();
  if (normalized.includes("image/jpeg") || normalized.includes("image/jpg")) {
    return "image/jpeg";
  }
  if (normalized.includes("image/webp")) {
    return "image/webp";
  }
  return "image/png";
}

/**
 * Maps ERA aspect ratios to diffusion-friendly pixel dimensions (multiples of 64).
 */
export function mapAspectRatioToDimensions(ratio: AspectRatio): {
  width: number;
  height: number;
} {
  switch (ratio) {
    case "1:1":
      return { width: 512, height: 512 };
    case "4:5":
      return { width: 512, height: 640 };
    case "9:16":
      return { width: 512, height: 896 };
    case "3:4":
    default:
      return { width: 576, height: 768 };
  }
}

/**
 * Converts ERA's 1..100 stylization intensity into a diffusion img2img strength.
 * Keeps strength bounded [0.35, 0.80] so facial structure stays recognizable.
 */
export function mapIntensityToStrength(intensity: number): number {
  const clamped = Math.max(1, Math.min(100, intensity));
  return Number((0.35 + (clamped / 100) * 0.45).toFixed(2));
}

export function createTimeoutController(timeoutMs: number): {
  signal: AbortSignal;
  clear: () => void;
} {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return {
    signal: controller.signal,
    clear: () => clearTimeout(timer),
  };
}

/**
 * Safely extracts an error summary string from an HTTP error response.
 */
export async function readHttpErrorMessage(
  response: Response,
  fallbackMessage: string
): Promise<string> {
  const contentType = response.headers.get("content-type") || "";
  try {
    if (contentType.includes("application/json")) {
      const payload = (await response.json()) as {
        error?: string | { message?: string };
        message?: string;
        errors?: Array<{ message?: string }>;
      };
      if (typeof payload.error === "string" && payload.error.trim()) {
        return payload.error.trim();
      }
      if (
        payload.error &&
        typeof payload.error === "object" &&
        typeof payload.error.message === "string" &&
        payload.error.message.trim()
      ) {
        return payload.error.message.trim();
      }
      if (Array.isArray(payload.errors) && payload.errors[0]?.message) {
        return payload.errors[0].message.trim();
      }
      if (typeof payload.message === "string" && payload.message.trim()) {
        return payload.message.trim();
      }
    }
    const text = (await response.text()).trim();
    if (text) {
      return text.slice(0, 300);
    }
  } catch {
    // Fall back when the body cannot be parsed.
  }
  return fallbackMessage;
}

export function mapHttpFailureToProviderError(params: {
  provider: string;
  status: number;
  message: string;
}): ImageGenerationError {
  const { provider, status, message } = params;

  if (status === 429) {
    return new ImageGenerationError({
      code: "PROVIDER_RATE_LIMITED",
      message: `${provider} rate limit reached. Please retry shortly.`,
      status: 429,
      retryable: true,
      provider,
    });
  }

  if (
    (status === 400 || status === 422) &&
    /safety|policy|nsfw|flagged|moderation/i.test(message)
  ) {
    return new ImageGenerationError({
      code: "PROVIDER_CONTENT_POLICY",
      message:
        "The uploaded image or prompt was rejected by the safety filter.",
      status: 422,
      retryable: false,
      provider,
    });
  }

  return new ImageGenerationError({
    code: "PROVIDER_API_ERROR",
    message,
    status: status >= 400 ? status : 502,
    retryable: status >= 500,
    provider,
  });
}

export function stripDataUriPrefix(value: string): string {
  const idx = value.indexOf("base64,");
  return idx >= 0 ? value.slice(idx + 7) : value;
}
