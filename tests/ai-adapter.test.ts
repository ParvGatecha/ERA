import test from "node:test";
import assert from "node:assert/strict";
import { APIConnectionTimeoutError, APIError } from "openai";
import {
  OpenAIImageProvider,
  mapAspectRatioToOpenAISize,
  type OpenAIImageClientLike,
} from "../src/lib/ai/providers/openai.ts";
import { CloudflareImageProvider } from "../src/lib/ai/providers/cloudflare.ts";
import { HuggingFaceImageProvider } from "../src/lib/ai/providers/huggingface.ts";
import {
  PROMPT_TEMPLATE_SPECS,
  buildStructuredPrompt,
  getPromptTemplateSpec,
} from "../src/lib/ai/prompt-engine.ts";
import {
  getActiveProviderName,
  getImageGenerationProvider,
  registerImageProvider,
} from "../src/lib/ai/registry.ts";
import { ImageGenerationError } from "../src/lib/ai/types.ts";
import { validateImageBuffer } from "../src/lib/security/upload.ts";

function buildValidPngBuffer(width: number, height: number): Buffer {
  const buf = Buffer.alloc(32);
  // PNG signature
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0);
  // IHDR chunk length & name
  buf.writeUInt32BE(13, 8);
  buf.write("IHDR", 12, "ascii");
  buf.writeUInt32BE(width, 16);
  buf.writeUInt32BE(height, 20);
  return buf;
}

test("OpenAIImageProvider reports unconfigured when API key is missing", async () => {
  const originalKey = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;

  try {
    const provider = new OpenAIImageProvider({ apiKey: "" });
    assert.equal(provider.isConfigured(), false);

    await assert.rejects(
      () =>
        provider.generateTransformation({
          referenceImage: buildValidPngBuffer(512, 512),
          referenceMimeType: "image/png",
          referenceFileName: "portrait.png",
          prompt: "Cinematic portrait",
          aspectRatio: "3:4",
          intensity: 75,
        }),
      (err: unknown) => {
        assert.ok(err instanceof ImageGenerationError);
        assert.equal(err.code, "PROVIDER_NOT_CONFIGURED");
        assert.equal(err.status, 503);
        assert.equal(err.retryable, false);
        return true;
      }
    );
  } finally {
    if (originalKey !== undefined) process.env.OPENAI_API_KEY = originalKey;
  }
});

test("OpenAIImageProvider submits reference image, mapped size, and decodes base64 output", async () => {
  const capturedBodies: Record<string, unknown>[] = [];
  const fakeOutput = Buffer.from("generated-jpeg-bytes");

  const mockClient: OpenAIImageClientLike = {
    images: {
      edit: async (body) => {
        capturedBodies.push(body);
        return {
          data: [
            {
              b64_json: fakeOutput.toString("base64"),
              revised_prompt: "Revised cinematic prompt",
            },
          ],
        };
      },
    },
  };

  const provider = new OpenAIImageProvider({
    client: mockClient,
    model: "gpt-image-1",
    timeoutMs: 30_000,
  });

  assert.equal(provider.isConfigured(), true);
  assert.equal(mapAspectRatioToOpenAISize("3:4"), "1024x1536");
  assert.equal(mapAspectRatioToOpenAISize("1:1"), "1024x1024");

  const result = await provider.generateTransformation({
    referenceImage: buildValidPngBuffer(512, 768),
    referenceMimeType: "image/png",
    referenceFileName: "subject.png",
    prompt: "Transform subject into cinematic protagonist",
    aspectRatio: "3:4",
    intensity: 75,
  });

  const capturedBody = capturedBodies[0];
  assert.ok(capturedBody);
  assert.equal(capturedBody.model, "gpt-image-1");
  assert.equal(capturedBody.size, "1024x1536");
  assert.equal(capturedBody.input_fidelity, "high");
  assert.equal(capturedBody.output_format, "jpeg");
  assert.equal(result.provider, "openai");
  assert.equal(result.model, "gpt-image-1");
  assert.deepEqual(result.imageBuffer, fakeOutput);
});

test("OpenAIImageProvider maps timeouts to retryable 504 PROVIDER_TIMEOUT", async () => {
  const mockClient: OpenAIImageClientLike = {
    images: {
      edit: async () => {
        throw new APIConnectionTimeoutError({ message: "Request timed out." });
      },
    },
  };

  const provider = new OpenAIImageProvider({
    client: mockClient,
    timeoutMs: 5000,
  });

  await assert.rejects(
    () =>
      provider.generateTransformation({
        referenceImage: buildValidPngBuffer(512, 512),
        referenceMimeType: "image/png",
        referenceFileName: "subject.png",
        prompt: "Test prompt",
        aspectRatio: "1:1",
        intensity: 60,
      }),
    (err: unknown) => {
      assert.ok(err instanceof ImageGenerationError);
      assert.equal(err.code, "PROVIDER_TIMEOUT");
      assert.equal(err.status, 504);
      assert.equal(err.retryable, true);
      return true;
    }
  );
});

test("OpenAIImageProvider maps 429 rate limits and content policy rejections", async () => {
  const rateLimitClient: OpenAIImageClientLike = {
    images: {
      edit: async () => {
        throw new APIError(429, {}, "Rate limit exceeded", new Headers());
      },
    },
  };

  const provider1 = new OpenAIImageProvider({ client: rateLimitClient });
  await assert.rejects(
    () =>
      provider1.generateTransformation({
        referenceImage: buildValidPngBuffer(512, 512),
        referenceMimeType: "image/png",
        referenceFileName: "subject.png",
        prompt: "Test",
        aspectRatio: "1:1",
        intensity: 60,
      }),
    (err: unknown) => {
      assert.ok(err instanceof ImageGenerationError);
      assert.equal(err.code, "PROVIDER_RATE_LIMITED");
      assert.equal(err.status, 429);
      assert.equal(err.retryable, true);
      return true;
    }
  );

  const policyClient: OpenAIImageClientLike = {
    images: {
      edit: async () => {
        throw new APIError(
          400,
          {
            message: "Your request was rejected by our safety system.",
            code: "moderation_blocked",
          },
          "Your request was rejected by our safety system.",
          new Headers()
        );
      },
    },
  };

  const provider2 = new OpenAIImageProvider({ client: policyClient });
  await assert.rejects(
    () =>
      provider2.generateTransformation({
        referenceImage: buildValidPngBuffer(512, 512),
        referenceMimeType: "image/png",
        referenceFileName: "subject.png",
        prompt: "Test",
        aspectRatio: "1:1",
        intensity: 60,
      }),
    (err: unknown) => {
      assert.ok(err instanceof ImageGenerationError);
      assert.equal(err.code, "PROVIDER_CONTENT_POLICY");
      assert.equal(err.status, 422);
      assert.equal(err.retryable, false);
      return true;
    }
  );
});

test("Prompt Engine defines all 18 required templates (including GTA & viral waves) with complete specs & identity guidance", () => {
  assert.equal(PROMPT_TEMPLATE_SPECS.length, 18);

  const expectedNames = [
    "Cinematic protagonist",
    "Vintage 1990s",
    "Cyberpunk universe",
    "Luxury editorial",
    "Bollywood movie poster",
    "Anime-inspired illustration",
    "Fantasy universe",
    "Futuristic city",
    "Retro magazine cover",
    "Dream world",
    "Instagram Baddie",
    "Dark Academia",
    "College Yearbook",
    "GTA Loading Screen",
    "Action Figure Box",
    "PS2 Game Character",
    "Storybook Anime",
    "Y2K Digicam",
  ];

  for (const name of expectedNames) {
    const spec = getPromptTemplateSpec(name);
    assert.ok(spec, `Missing prompt spec for ${name}`);
    assert.ok(spec.visualStyle.length > 10);
    assert.ok(spec.lighting.length > 10);
    assert.ok(spec.background.length > 10);
    assert.ok(spec.clothing.length > 10);
    assert.ok(spec.composition.length > 10);
    assert.ok(spec.cameraPerspective.length > 10);
    assert.ok(spec.colourGrading.length > 10);
    assert.ok(spec.identityPreservation.length > 20);
    assert.doesNotMatch(spec.identityPreservation, /100%|perfect identity/i);

    const built = buildStructuredPrompt(spec, {
      aspectRatio: "4:5",
      intensity: 75,
      finish: "35mm Halation",
    });
    assert.match(built.prompt, /Identity Preservation:/);
    assert.match(built.prompt, /Target framing aspect ratio: 4:5/);
  }
});

test("Provider registry supports registering additional providers cleanly", () => {
  registerImageProvider("custom-mock-test", () => ({
    name: "custom-mock-test",
    isConfigured: () => true,
    generateTransformation: async () => ({
      imageBuffer: Buffer.from("abc"),
      mimeType: "image/jpeg",
      provider: "custom-mock-test",
      model: "v1",
    }),
  }));

  const resolved = getImageGenerationProvider("custom-mock-test");
  assert.equal(resolved.name, "custom-mock-test");
  assert.equal(resolved.isConfigured(), true);
});

test("Upload validator checks magic bytes and minimum portrait dimensions", () => {
  const validPng = buildValidPngBuffer(640, 800);
  const res = validateImageBuffer(validPng, "portrait.png", "original");
  assert.equal(res.mimeType, "image/png");
  assert.equal(res.width, 640);
  assert.equal(res.height, 800);

  const tinyPng = buildValidPngBuffer(120, 120);
  assert.throws(
    () => validateImageBuffer(tinyPng, "tiny.png", "original"),
    (err: unknown) =>
      err instanceof Error && err.message.includes("Minimum size is 256×256px")
  );

  const nonImage = Buffer.from("not-an-image-file-contents");
  assert.throws(
    () => validateImageBuffer(nonImage, "fake.jpg", "original"),
    (err: unknown) =>
      err instanceof Error && err.message.includes("Invalid image binary signature")
  );
});

test("Registry includes free cloudflare and huggingface providers out of the box", () => {
  const cf = getImageGenerationProvider("cloudflare");
  const hf = getImageGenerationProvider("huggingface");
  assert.equal(cf.name, "cloudflare");
  assert.equal(hf.name, "huggingface");

  const prevProvider = process.env.ERA_IMAGE_PROVIDER;
  const prevCfAccount = process.env.CLOUDFLARE_ACCOUNT_ID;
  const prevCfToken = process.env.CLOUDFLARE_API_TOKEN;
  delete process.env.ERA_IMAGE_PROVIDER;
  process.env.CLOUDFLARE_ACCOUNT_ID = "acc-test";
  process.env.CLOUDFLARE_API_TOKEN = "tok-test";

  try {
    assert.equal(getActiveProviderName(), "cloudflare");
  } finally {
    if (prevProvider !== undefined) process.env.ERA_IMAGE_PROVIDER = prevProvider;
    else delete process.env.ERA_IMAGE_PROVIDER;
    if (prevCfAccount !== undefined) process.env.CLOUDFLARE_ACCOUNT_ID = prevCfAccount;
    else delete process.env.CLOUDFLARE_ACCOUNT_ID;
    if (prevCfToken !== undefined) process.env.CLOUDFLARE_API_TOKEN = prevCfToken;
    else delete process.env.CLOUDFLARE_API_TOKEN;
  }
});

test("CloudflareImageProvider defaults to FLUX.2 Klein 4B multipart and also supports SD img2img JSON", async () => {
  const pngBytes = buildValidPngBuffer(576, 768);
  const captured: {
    url: string;
    jsonBody?: Record<string, unknown>;
    form?: FormData;
  } = { url: "" };

  const sdProvider = new CloudflareImageProvider({
    accountId: "cf-account-123",
    apiToken: "cf-token-xyz",
    model: "@cf/runwayml/stable-diffusion-v1-5-img2img",
    fetchImpl: (async (url, init) => {
      captured.url = String(url);
      captured.jsonBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return new Response(new Uint8Array(pngBytes), {
        status: 200,
        headers: { "content-type": "image/png" },
      });
    }) as typeof fetch,
  });

  assert.equal(sdProvider.isConfigured(), true);
  const sdResult = await sdProvider.generateTransformation({
    referenceImage: buildValidPngBuffer(512, 512),
    referenceMimeType: "image/png",
    referenceFileName: "portrait.png",
    prompt: "Cinematic neon rain portrait",
    aspectRatio: "3:4",
    intensity: 75,
  });

  assert.match(
    captured.url,
    /accounts\/cf-account-123\/ai\/run\/@cf\/runwayml\/stable-diffusion-v1-5-img2img$/
  );
  assert.ok(captured.jsonBody);
  assert.equal(typeof captured.jsonBody.image_b64, "string");
  assert.equal(captured.jsonBody.width, 576);
  assert.equal(captured.jsonBody.height, 768);
  assert.equal(sdResult.provider, "cloudflare");
  assert.equal(sdResult.mimeType, "image/png");
  assert.deepEqual(sdResult.imageBuffer, pngBytes);

  const prevCfModel = process.env.CLOUDFLARE_IMAGE_MODEL;
  delete process.env.CLOUDFLARE_IMAGE_MODEL;
  const fluxProvider = new CloudflareImageProvider({
    accountId: "cf-account-123",
    apiToken: "cf-token-xyz",
    fetchImpl: (async (_url, init) => {
      captured.form = init?.body as FormData;
      return new Response(
        JSON.stringify({
          success: true,
          result: { image: pngBytes.toString("base64") },
        }),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        }
      );
    }) as typeof fetch,
  });

  const fluxResult = await (async () => {
    try {
      return await fluxProvider.generateTransformation({
        referenceImage: buildValidPngBuffer(512, 512),
        referenceMimeType: "image/png",
        referenceFileName: "portrait.png",
        prompt: "Editorial fashion portrait",
        aspectRatio: "1:1",
        intensity: 60,
      });
    } finally {
      if (prevCfModel !== undefined) process.env.CLOUDFLARE_IMAGE_MODEL = prevCfModel;
    }
  })();

  assert.ok(captured.form instanceof FormData);
  assert.ok(captured.form.get("input_image_0"));
  assert.equal(captured.form.get("width"), "512");
  assert.equal(fluxResult.model, "@cf/black-forest-labs/flux-2-klein-4b");
  assert.deepEqual(fluxResult.imageBuffer, pngBytes);
});

test("HuggingFaceImageProvider sends router payload and maps 503 loading / 429 limits", async () => {
  const pngBytes = buildValidPngBuffer(512, 640);
  const captured: {
    auth: string;
    payload?: { inputs?: string; parameters?: Record<string, unknown> };
  } = { auth: "" };

  const hfProvider = new HuggingFaceImageProvider({
    apiToken: "hf_test_token",
    fetchImpl: (async (_url, init) => {
      const headers = init?.headers as Record<string, string>;
      captured.auth = headers.Authorization;
      captured.payload = JSON.parse(String(init?.body)) as {
        inputs?: string;
        parameters?: Record<string, unknown>;
      };
      return new Response(new Uint8Array(pngBytes), {
        status: 200,
        headers: { "content-type": "image/png" },
      });
    }) as typeof fetch,
  });

  assert.equal(hfProvider.isConfigured(), true);
  const res = await hfProvider.generateTransformation({
    referenceImage: buildValidPngBuffer(512, 512),
    referenceMimeType: "image/png",
    referenceFileName: "portrait.png",
    prompt: "Dream world portrait",
    aspectRatio: "4:5",
    intensity: 75,
  });

  assert.equal(captured.auth, "Bearer hf_test_token");
  assert.ok(captured.payload?.inputs?.startsWith("data:image/png;base64,"));
  assert.equal(res.provider, "huggingface");
  assert.deepEqual(res.imageBuffer, pngBytes);

  const warmingProvider = new HuggingFaceImageProvider({
    apiToken: "hf_test_token",
    fetchImpl: (async () =>
      new Response(JSON.stringify({ error: "Model is currently loading" }), {
        status: 503,
        headers: { "content-type": "application/json" },
      })) as typeof fetch,
  });

  await assert.rejects(
    () =>
      warmingProvider.generateTransformation({
        referenceImage: buildValidPngBuffer(512, 512),
        referenceMimeType: "image/png",
        referenceFileName: "portrait.png",
        prompt: "Test",
        aspectRatio: "1:1",
        intensity: 60,
      }),
    (err: unknown) => {
      assert.ok(err instanceof ImageGenerationError);
      assert.equal(err.status, 503);
      assert.equal(err.retryable, true);
      return true;
    }
  );
});
