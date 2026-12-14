import {
  type ImageGenerationInput,
  type ImageGenerationProvider,
  type ImageGenerationResult,
  ImageGenerationError,
} from "../types.ts";
import {
  createTimeoutController,
  inferImageMimeType,
  mapAspectRatioToDimensions,
  mapHttpFailureToProviderError,
  mapIntensityToStrength,
  readHttpErrorMessage,
  stripDataUriPrefix,
} from "./http-helpers.ts";

export interface CloudflareAdapterConfig {
  accountId?: string;
  apiToken?: string;
  model?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

const DEFAULT_MODEL = "@cf/black-forest-labs/flux-2-klein-4b";
const DEFAULT_TIMEOUT_MS = 90_000;

/**
 * Free-tier-friendly AI image adapter powered by Cloudflare Workers AI
 * (10,000 free neurons/day without credit card billing).
 */
export class CloudflareImageProvider implements ImageGenerationProvider {
  public readonly name = "cloudflare";
  private readonly accountId: string | undefined;
  private readonly apiToken: string | undefined;
  private readonly model: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(config?: CloudflareAdapterConfig) {
    this.accountId = config?.accountId ?? process.env.CLOUDFLARE_ACCOUNT_ID;
    this.apiToken = config?.apiToken ?? process.env.CLOUDFLARE_API_TOKEN;
    this.model =
      config?.model ?? process.env.CLOUDFLARE_IMAGE_MODEL ?? DEFAULT_MODEL;
    const envTimeout = Number(process.env.CLOUDFLARE_IMAGE_TIMEOUT_MS);
    this.timeoutMs =
      config?.timeoutMs ??
      (Number.isFinite(envTimeout) && envTimeout > 0
        ? envTimeout
        : DEFAULT_TIMEOUT_MS);
    this.fetchImpl = config?.fetchImpl ?? fetch;
  }

  public isConfigured(): boolean {
    return Boolean(
      this.accountId &&
        this.accountId.trim() &&
        this.apiToken &&
        this.apiToken.trim()
    );
  }

  public getConfigurationHint(): string {
    return "Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in .env (free tier includes 10,000 neurons/day).";
  }

  private getEndpoint(): string {
    const accountId = this.accountId?.trim();
    const model = this.model.trim();
    return `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`;
  }

  public async generateTransformation(
    input: ImageGenerationInput
  ): Promise<ImageGenerationResult> {
    if (!this.isConfigured()) {
      throw new ImageGenerationError({
        code: "PROVIDER_NOT_CONFIGURED",
        message: `Cloudflare Workers AI is not configured. ${this.getConfigurationHint()}`,
        status: 503,
        retryable: false,
        provider: this.name,
      });
    }

    const timeoutMs = input.timeoutMs ?? this.timeoutMs;
    const timeout = createTimeoutController(timeoutMs);
    const { width, height } = mapAspectRatioToDimensions(input.aspectRatio);
    const strength = mapIntensityToStrength(input.intensity);
    const token = this.apiToken!.trim();
    const isFlux2 = this.model.includes("flux-2");

    try {
      let response: Response;

      if (isFlux2) {
        const form = new FormData();
        form.append("prompt", input.prompt);
        form.append("width", String(width));
        form.append("height", String(height));
        if (!this.model.includes("klein")) {
          form.append("steps", "20");
        }
        const blob = new Blob([new Uint8Array(input.referenceImage)], {
          type: input.referenceMimeType,
        });
        form.append("input_image_0", blob, input.referenceFileName);

        response = await this.fetchImpl(this.getEndpoint(), {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: form,
          signal: timeout.signal,
        });
      } else {
        response = await this.fetchImpl(this.getEndpoint(), {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "image/png",
          },
          body: JSON.stringify({
            prompt: input.prompt,
            image_b64: input.referenceImage.toString("base64"),
            strength,
            width,
            height,
            num_steps: 20,
            guidance: 7.5,
          }),
          signal: timeout.signal,
        });
      }

      if (!response.ok) {
        const message = await readHttpErrorMessage(
          response,
          `Cloudflare Workers AI returned HTTP ${response.status}.`
        );
        throw mapHttpFailureToProviderError({
          provider: this.name,
          status: response.status,
          message,
        });
      }

      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const payload = (await response.json()) as {
          success?: boolean;
          result?: { image?: string };
          errors?: Array<{ message?: string }>;
        };
        if (payload.success === false) {
          throw new ImageGenerationError({
            code: "PROVIDER_API_ERROR",
            message:
              payload.errors?.[0]?.message ||
              "Cloudflare Workers AI reported an inference failure.",
            status: 502,
            retryable: true,
            provider: this.name,
          });
        }
        const encoded = payload.result?.image;
        if (!encoded) {
          throw new ImageGenerationError({
            code: "PROVIDER_INVALID_RESPONSE",
            message:
              "Cloudflare Workers AI JSON response did not contain result.image.",
            status: 502,
            retryable: true,
            provider: this.name,
          });
        }
        const imageBuffer = Buffer.from(stripDataUriPrefix(encoded), "base64");
        if (imageBuffer.length === 0) {
          throw new ImageGenerationError({
            code: "PROVIDER_INVALID_RESPONSE",
            message: "Cloudflare Workers AI returned an empty base64 image.",
            status: 502,
            retryable: true,
            provider: this.name,
          });
        }
        return {
          imageBuffer,
          mimeType: inferImageMimeType(imageBuffer, "image/png"),
          provider: this.name,
          model: this.model,
        };
      }

      const imageBuffer = Buffer.from(await response.arrayBuffer());
      if (imageBuffer.length === 0) {
        throw new ImageGenerationError({
          code: "PROVIDER_INVALID_RESPONSE",
          message: "Cloudflare Workers AI returned an empty image body.",
          status: 502,
          retryable: true,
          provider: this.name,
        });
      }

      return {
        imageBuffer,
        mimeType: inferImageMimeType(imageBuffer, contentType),
        provider: this.name,
        model: this.model,
      };
    } catch (error) {
      if (error instanceof ImageGenerationError) {
        throw error;
      }

      if (error instanceof Error && error.name === "AbortError") {
        throw new ImageGenerationError({
          code: "PROVIDER_TIMEOUT",
          message: `Cloudflare image generation timed out after ${Math.round(
            timeoutMs / 1000
          )}s. You can safely retry without losing credits.`,
          status: 504,
          retryable: true,
          provider: this.name,
        });
      }

      throw new ImageGenerationError({
        code: "PROVIDER_API_ERROR",
        message:
          error instanceof Error
            ? error.message
            : "Unexpected failure calling Cloudflare Workers AI.",
        status: 502,
        retryable: true,
        provider: this.name,
      });
    } finally {
      timeout.clear();
    }
  }
}
