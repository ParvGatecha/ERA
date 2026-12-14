import OpenAI, {
  APIConnectionTimeoutError,
  APIError as OpenAIAPIError,
  toFile,
} from "openai";
import {
  type AspectRatio,
  type ImageGenerationInput,
  type ImageGenerationProvider,
  type ImageGenerationResult,
  ImageGenerationError,
} from "../types.ts";

export interface OpenAIImageClientLike {
  images: {
    edit: (
      body: Record<string, unknown>,
      options?: { signal?: AbortSignal; timeout?: number }
    ) => Promise<{
      data?: Array<{
        b64_json?: string;
        url?: string;
        revised_prompt?: string;
      }>;
    }>;
  };
}

export interface OpenAIAdapterConfig {
  apiKey?: string;
  model?: string;
  timeoutMs?: number;
  client?: OpenAIImageClientLike;
  fetchImpl?: typeof fetch;
}

const DEFAULT_MODEL = "gpt-image-1";
const DEFAULT_TIMEOUT_MS = 90_000;

export function mapAspectRatioToOpenAISize(
  ratio: AspectRatio
): "1024x1536" | "1024x1024" {
  switch (ratio) {
    case "1:1":
      return "1024x1024";
    case "3:4":
    case "4:5":
    case "9:16":
    default:
      return "1024x1536";
  }
}

export class OpenAIImageProvider implements ImageGenerationProvider {
  public readonly name = "openai";
  private readonly apiKey: string | undefined;
  private readonly model: string;
  private readonly timeoutMs: number;
  private readonly injectedClient?: OpenAIImageClientLike;
  private readonly fetchImpl: typeof fetch;

  constructor(config?: OpenAIAdapterConfig) {
    this.apiKey = config?.apiKey ?? process.env.OPENAI_API_KEY;
    this.model =
      config?.model ?? process.env.OPENAI_IMAGE_MODEL ?? DEFAULT_MODEL;
    const envTimeout = Number(process.env.OPENAI_IMAGE_TIMEOUT_MS);
    this.timeoutMs =
      config?.timeoutMs ??
      (Number.isFinite(envTimeout) && envTimeout > 0
        ? envTimeout
        : DEFAULT_TIMEOUT_MS);
    this.injectedClient = config?.client;
    this.fetchImpl = config?.fetchImpl ?? fetch;
  }

  public isConfigured(): boolean {
    return Boolean(this.injectedClient || (this.apiKey && this.apiKey.trim()));
  }

  public getConfigurationHint(): string {
    return "Set OPENAI_API_KEY in .env (or switch ERA_IMAGE_PROVIDER to cloudflare or huggingface for free-tier testing).";
  }

  private getClient(): OpenAIImageClientLike {
    if (this.injectedClient) {
      return this.injectedClient;
    }
    if (!this.apiKey || !this.apiKey.trim()) {
      throw new ImageGenerationError({
        code: "PROVIDER_NOT_CONFIGURED",
        message:
          "OpenAI image generation is not configured. Set OPENAI_API_KEY in the server environment.",
        status: 503,
        retryable: false,
        provider: this.name,
      });
    }

    return new OpenAI({
      apiKey: this.apiKey.trim(),
      timeout: this.timeoutMs,
      maxRetries: 0,
    }) as unknown as OpenAIImageClientLike;
  }

  public async generateTransformation(
    input: ImageGenerationInput
  ): Promise<ImageGenerationResult> {
    if (!this.isConfigured()) {
      throw new ImageGenerationError({
        code: "PROVIDER_NOT_CONFIGURED",
        message:
          "OpenAI image generation is not configured. Set OPENAI_API_KEY in the server environment.",
        status: 503,
        retryable: false,
        provider: this.name,
      });
    }

    const client = this.getClient();
    const timeoutMs = input.timeoutMs ?? this.timeoutMs;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const referenceFile = await toFile(
        input.referenceImage,
        input.referenceFileName,
        { type: input.referenceMimeType }
      );

      const size = mapAspectRatioToOpenAISize(input.aspectRatio);
      const requestBody: Record<string, unknown> = {
        model: this.model,
        image: referenceFile,
        prompt: input.prompt,
        size,
        quality: "high",
        output_format: "jpeg",
        n: 1,
      };

      if (this.model.startsWith("gpt-image")) {
        requestBody.input_fidelity = input.intensity <= 85 ? "high" : "low";
      }

      const response = await client.images.edit(requestBody, {
        signal: controller.signal,
        timeout: timeoutMs,
      });

      const first = response.data?.[0];
      if (!first) {
        throw new ImageGenerationError({
          code: "PROVIDER_INVALID_RESPONSE",
          message: "OpenAI returned an empty image generation response.",
          status: 502,
          retryable: true,
          provider: this.name,
        });
      }

      if (first.b64_json) {
        return {
          imageBuffer: Buffer.from(first.b64_json, "base64"),
          mimeType: "image/jpeg",
          provider: this.name,
          model: this.model,
          revisedPrompt: first.revised_prompt,
        };
      }

      if (first.url) {
        const imgRes = await this.fetchImpl(first.url, {
          signal: controller.signal,
        });
        if (!imgRes.ok) {
          throw new ImageGenerationError({
            code: "PROVIDER_INVALID_RESPONSE",
            message: "Failed to download generated image from OpenAI URL.",
            status: 502,
            retryable: true,
            provider: this.name,
          });
        }
        return {
          imageBuffer: Buffer.from(await imgRes.arrayBuffer()),
          mimeType: "image/jpeg",
          provider: this.name,
          model: this.model,
          revisedPrompt: first.revised_prompt,
        };
      }

      throw new ImageGenerationError({
        code: "PROVIDER_INVALID_RESPONSE",
        message: "OpenAI response did not include image bytes or URL.",
        status: 502,
        retryable: true,
        provider: this.name,
      });
    } catch (error) {
      if (error instanceof ImageGenerationError) {
        throw error;
      }

      if (
        error instanceof APIConnectionTimeoutError ||
        (error instanceof Error && error.name === "AbortError")
      ) {
        throw new ImageGenerationError({
          code: "PROVIDER_TIMEOUT",
          message: `AI image generation timed out after ${Math.round(
            timeoutMs / 1000
          )}s. You can safely retry without losing credits.`,
          status: 504,
          retryable: true,
          provider: this.name,
        });
      }

      if (error instanceof OpenAIAPIError) {
        if (error.status === 429) {
          throw new ImageGenerationError({
            code: "PROVIDER_RATE_LIMITED",
            message:
              "AI image provider is currently rate limited. Please retry shortly.",
            status: 429,
            retryable: true,
            provider: this.name,
          });
        }
        if (
          error.status === 400 &&
          (error.code === "moderation_blocked" ||
            error.code === "content_policy_violation" ||
            /safety|policy|moderation/i.test(error.message))
        ) {
          throw new ImageGenerationError({
            code: "PROVIDER_CONTENT_POLICY",
            message:
              "The uploaded image or prompt was rejected by the safety filter.",
            status: 422,
            retryable: false,
            provider: this.name,
          });
        }
        throw new ImageGenerationError({
          code: "PROVIDER_API_ERROR",
          message: error.message || "OpenAI image API returned an error.",
          status: error.status && error.status >= 400 ? error.status : 502,
          retryable: !error.status || error.status >= 500,
          provider: this.name,
        });
      }

      throw new ImageGenerationError({
        code: "PROVIDER_API_ERROR",
        message:
          error instanceof Error
            ? error.message
            : "Unexpected failure calling AI image generation provider.",
        status: 502,
        retryable: true,
        provider: this.name,
      });
    } finally {
      clearTimeout(timer);
    }
  }
}
