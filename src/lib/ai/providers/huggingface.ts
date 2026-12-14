import {
  type ImageGenerationInput,
  type ImageGenerationProvider,
  type ImageGenerationResult,
  ImageGenerationError,
} from "../types.ts";
import {
  createTimeoutController,
  inferImageMimeType,
  mapHttpFailureToProviderError,
  mapIntensityToStrength,
  readHttpErrorMessage,
  stripDataUriPrefix,
} from "./http-helpers.ts";

export interface HuggingFaceAdapterConfig {
  apiToken?: string;
  model?: string;
  endpoint?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

const DEFAULT_MODEL = "black-forest-labs/FLUX.1-dev";
const DEFAULT_TIMEOUT_MS = 90_000;

/**
 * Free-tier-friendly AI image adapter powered by Hugging Face Inference Router.
 */
export class HuggingFaceImageProvider implements ImageGenerationProvider {
  public readonly name = "huggingface";
  private readonly apiToken: string | undefined;
  private readonly model: string;
  private readonly endpoint: string | undefined;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(config?: HuggingFaceAdapterConfig) {
    this.apiToken =
      config?.apiToken ??
      process.env.HF_TOKEN ??
      process.env.HUGGINGFACE_API_KEY;
    this.model =
      config?.model ?? process.env.HF_IMAGE_MODEL ?? DEFAULT_MODEL;
    this.endpoint = config?.endpoint ?? process.env.HF_IMAGE_ENDPOINT;
    const envTimeout = Number(process.env.HF_IMAGE_TIMEOUT_MS);
    this.timeoutMs =
      config?.timeoutMs ??
      (Number.isFinite(envTimeout) && envTimeout > 0
        ? envTimeout
        : DEFAULT_TIMEOUT_MS);
    this.fetchImpl = config?.fetchImpl ?? fetch;
  }

  public isConfigured(): boolean {
    return Boolean(this.apiToken && this.apiToken.trim());
  }

  public getConfigurationHint(): string {
    return "Set HF_TOKEN in .env (free Hugging Face access token with Inference Providers permission).";
  }

  private getTargetUrl(): string {
    if (this.endpoint && this.endpoint.trim()) {
      return this.endpoint.trim();
    }
    const modelPath = this.model
      .trim()
      .split("/")
      .map((segment) => encodeURIComponent(segment))
      .join("/");
    return `https://router.huggingface.co/hf-inference/models/${modelPath}`;
  }

  public async generateTransformation(
    input: ImageGenerationInput
  ): Promise<ImageGenerationResult> {
    if (!this.isConfigured()) {
      throw new ImageGenerationError({
        code: "PROVIDER_NOT_CONFIGURED",
        message: `Hugging Face Inference is not configured. ${this.getConfigurationHint()}`,
        status: 503,
        retryable: false,
        provider: this.name,
      });
    }

    const timeoutMs = input.timeoutMs ?? this.timeoutMs;
    const timeout = createTimeoutController(timeoutMs);
    const strength = mapIntensityToStrength(input.intensity);
    const dataUri = `data:${input.referenceMimeType};base64,${input.referenceImage.toString("base64")}`;

    try {
      const response = await this.fetchImpl(this.getTargetUrl(), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiToken!.trim()}`,
          "Content-Type": "application/json",
          Accept: "image/png",
        },
        body: JSON.stringify({
          inputs: dataUri,
          parameters: {
            prompt: input.prompt,
            negative_prompt:
              "blurry, distorted face, extra limbs, duplicate face, low quality, watermark, text",
            guidance_scale: 7.5,
            num_inference_steps: 28,
            strength,
          },
        }),
        signal: timeout.signal,
      });

      if (!response.ok) {
        const message = await readHttpErrorMessage(
          response,
          `Hugging Face Inference returned HTTP ${response.status}.`
        );
        if (response.status === 503) {
          throw new ImageGenerationError({
            code: "PROVIDER_API_ERROR",
            message: `Hugging Face model is warming up or temporarily unavailable (${message}). Please retry shortly.`,
            status: 503,
            retryable: true,
            provider: this.name,
          });
        }
        if (response.status === 402) {
          throw new ImageGenerationError({
            code: "PROVIDER_API_ERROR",
            message:
              "Hugging Face free monthly inference credits are exhausted for this token.",
            status: 402,
            retryable: false,
            provider: this.name,
          });
        }
        throw mapHttpFailureToProviderError({
          provider: this.name,
          status: response.status,
          message,
        });
      }

      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const payload = (await response.json()) as
          | { image?: string; b64_json?: string }
          | Array<{ image?: string; b64_json?: string }>;
        const first = Array.isArray(payload) ? payload[0] : payload;
        const encoded = first?.image || first?.b64_json;
        if (!encoded) {
          throw new ImageGenerationError({
            code: "PROVIDER_INVALID_RESPONSE",
            message: "Hugging Face JSON response did not include image bytes.",
            status: 502,
            retryable: true,
            provider: this.name,
          });
        }
        const imageBuffer = Buffer.from(stripDataUriPrefix(encoded), "base64");
        if (imageBuffer.length === 0) {
          throw new ImageGenerationError({
            code: "PROVIDER_INVALID_RESPONSE",
            message: "Hugging Face returned an empty base64 image.",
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
          message: "Hugging Face Inference returned an empty image body.",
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
          message: `Hugging Face image generation timed out after ${Math.round(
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
            : "Unexpected failure calling Hugging Face Inference.",
        status: 502,
        retryable: true,
        provider: this.name,
      });
    } finally {
      timeout.clear();
    }
  }
}
