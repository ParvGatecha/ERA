export type AspectRatio = "3:4" | "4:5" | "9:16" | "1:1";

export interface PromptTemplateSpec {
  slug: string;
  name: string;
  category: "Cinema" | "Editorial" | "Nostalgia" | "Sci-Fi" | "Fantasy";
  creditCost: number;
  visualStyle: string;
  lighting: string;
  background: string;
  clothing: string;
  composition: string;
  cameraPerspective: string;
  colourGrading: string;
  aspectRatio: AspectRatio;
  identityPreservation: string;
}

export interface BuiltPrompt {
  prompt: string;
  templateSlug: string;
  templateName: string;
  aspectRatio: AspectRatio;
  intensity: number;
  finish: string;
  spec: PromptTemplateSpec;
}

export interface ImageGenerationInput {
  referenceImage: Buffer;
  referenceMimeType: "image/jpeg" | "image/png" | "image/webp";
  referenceFileName: string;
  prompt: string;
  aspectRatio: AspectRatio;
  intensity: number;
  timeoutMs?: number;
}

export interface ImageGenerationResult {
  imageBuffer: Buffer;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  provider: string;
  model: string;
  revisedPrompt?: string;
}

export type ProviderErrorCode =
  | "PROVIDER_NOT_CONFIGURED"
  | "PROVIDER_TIMEOUT"
  | "PROVIDER_RATE_LIMITED"
  | "PROVIDER_CONTENT_POLICY"
  | "PROVIDER_INVALID_RESPONSE"
  | "PROVIDER_API_ERROR";

export class ImageGenerationError extends Error {
  public readonly code: ProviderErrorCode;
  public readonly status: number;
  public readonly retryable: boolean;
  public readonly provider: string;

  constructor(params: {
    code: ProviderErrorCode;
    message: string;
    status: number;
    retryable: boolean;
    provider: string;
  }) {
    super(params.message);
    this.name = "ImageGenerationError";
    this.code = params.code;
    this.status = params.status;
    this.retryable = params.retryable;
    this.provider = params.provider;
  }
}

export interface ImageGenerationProvider {
  readonly name: string;
  isConfigured(): boolean;
  getConfigurationHint?(): string;
  generateTransformation(
    input: ImageGenerationInput
  ): Promise<ImageGenerationResult>;
}
