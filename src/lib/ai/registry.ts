import { CloudflareImageProvider } from "./providers/cloudflare.ts";
import { HuggingFaceImageProvider } from "./providers/huggingface.ts";
import { OpenAIImageProvider } from "./providers/openai.ts";
import {
  ImageGenerationError,
  type ImageGenerationProvider,
} from "./types.ts";

export type ProviderFactory = () => ImageGenerationProvider;

const providerRegistry = new Map<string, ProviderFactory>([
  ["openai", () => new OpenAIImageProvider()],
  ["cloudflare", () => new CloudflareImageProvider()],
  ["huggingface", () => new HuggingFaceImageProvider()],
]);

export function registerImageProvider(
  name: string,
  factory: ProviderFactory
) {
  providerRegistry.set(name.toLowerCase(), factory);
}

export function getActiveProviderName(): string {
  const configured = process.env.ERA_IMAGE_PROVIDER?.trim().toLowerCase();
  if (configured) {
    return configured;
  }

  if (
    process.env.CLOUDFLARE_ACCOUNT_ID?.trim() &&
    process.env.CLOUDFLARE_API_TOKEN?.trim()
  ) {
    return "cloudflare";
  }

  if (
    process.env.HF_TOKEN?.trim() ||
    process.env.HUGGINGFACE_API_KEY?.trim()
  ) {
    return "huggingface";
  }

  if (process.env.OPENAI_API_KEY?.trim()) {
    return "openai";
  }

  return "cloudflare";
}

export function getImageGenerationProvider(
  providerName?: string
): ImageGenerationProvider {
  const key = (providerName || getActiveProviderName()).trim().toLowerCase();
  const factory = providerRegistry.get(key);
  if (!factory) {
    throw new ImageGenerationError({
      code: "PROVIDER_NOT_CONFIGURED",
      message: `Image generation provider "${key}" is not registered.`,
      status: 503,
      retryable: false,
      provider: key,
    });
  }
  return factory();
}
