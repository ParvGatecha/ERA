"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Flame,
  ImagePlus,
  Layers,
  Lock,
  RefreshCw,
  ServerCrash,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { TRANSFORMATIONS } from "@/data/eras";
import { useEra } from "@/context/EraContext";
import { trackClientEvent } from "@/lib/analytics/client";
import { ERA_EVENTS } from "@/lib/analytics/events";
import { SectionEyebrow } from "@/components/ui/MotionPrimitives";
import { GenerationStage } from "@/components/era/GenerationStage";
import { TransformationReveal } from "@/components/era/TransformationReveal";
import {
  buildAuthWithNextHref,
  buildRecreateHref,
} from "@/lib/viral/challenge";

const STEPS = [
  { num: 1, label: "Upload" },
  { num: 2, label: "Select ERA" },
  { num: 3, label: "Settings" },
  { num: 4, label: "Generate" },
  { num: 5, label: "View & Share" },
];

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ACCEPTED_EXT = [".jpg", ".jpeg", ".png", ".webp"];
const MAX_BYTES = 15 * 1024 * 1024;
const MIN_DIM = 256;
const MAX_DIM = 8192;

const RATIOS = [
  { id: "3:4", label: "3:4 Editorial" },
  { id: "4:5", label: "4:5 Instagram" },
  { id: "9:16", label: "9:16 TikTok / Reels" },
  { id: "1:1", label: "1:1 Square" },
] as const;

const FINISHES = [
  "Editorial Raw",
  "35mm Halation",
  "Sculpted Studio",
  "Soft Prism",
];

function createClientRequestKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `era-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function CreateWorkflow() {
  const searchParams = useSearchParams();
  const initialSlug = searchParams.get("style");
  const initialRatio = searchParams.get("ratio");
  const isChallenge = searchParams.get("challenge") === "1";
  const challengerName = searchParams.get("challenger");
  const sourceShareSlug = searchParams.get("share");
  const referralCode = searchParams.get("ref");

  const { user, credits, supabaseConfigured, refreshAccountData, showToast } =
    useEra();

  const [step, setStep] = useState<number>(1);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageDims, setImageDims] = useState<{ w: number; h: number } | null>(
    null
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [permissionConfirmed, setPermissionConfirmed] = useState(false);

  const [selectedStyleId, setSelectedStyleId] = useState<string>(() => {
    const found = TRANSFORMATIONS.find((t) => t.slug === initialSlug);
    return found ? found.id : TRANSFORMATIONS[0].id;
  });

  const [aspectRatio, setAspectRatio] = useState<string>(() =>
    RATIOS.some((r) => r.id === initialRatio) ? (initialRatio as string) : "3:4"
  );
  const [intensity, setIntensity] = useState<number>(75);
  const [finish, setFinish] = useState<string>(FINISHES[0]);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    createClientRequestKey()
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusPhase, setStatusPhase] = useState<string>("");
  const [apiResponse, setApiResponse] = useState<{
    ok: boolean;
    code?: string;
    message: string;
    retryable?: boolean;
    provider?: string;
    model?: string | null;
    transformationId?: string;
    generatedSignedUrl?: string | null;
    originalSignedUrl?: string | null;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedStyle = useMemo(
    () =>
      TRANSFORMATIONS.find((t) => t.id === selectedStyleId) ??
      TRANSFORMATIONS[0],
    [selectedStyleId]
  );

  const returnToCreateHref = useMemo(
    () =>
      buildRecreateHref({
        templateSlug: selectedStyle.slug,
        ratio: aspectRatio,
        isChallenge,
        challengerName,
        shareSlug: sourceShareSlug,
        referralCode,
      }),
    [
      selectedStyle.slug,
      aspectRatio,
      isChallenge,
      challengerName,
      sourceShareSlug,
      referralCode,
    ]
  );

  const trackedChallengeAcceptRef = useRef(false);
  useEffect(() => {
    if (isChallenge && !trackedChallengeAcceptRef.current) {
      trackedChallengeAcceptRef.current = true;
      trackClientEvent(ERA_EVENTS.CHALLENGE_ACCEPTED, {
        templateSlug: initialSlug ?? selectedStyle.slug,
        challengerName,
        shareSlug: sourceShareSlug,
      });
    }
  }, [isChallenge, challengerName, sourceShareSlug, initialSlug, selectedStyle.slug]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const validateAndSetFile = (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);

    const lower = file.name.toLowerCase();
    const validMime = ACCEPTED_TYPES.includes(file.type);
    const validExt = ACCEPTED_EXT.some((ext) => lower.endsWith(ext));

    if (!validMime && !validExt) {
      setUploadError(
        `"${file.name}" is not a supported format. Please upload a JPG, PNG, or WEBP photograph.`
      );
      return;
    }

    if (file.size > MAX_BYTES) {
      const mb = (file.size / (1024 * 1024)).toFixed(1);
      setUploadError(
        `File size (${mb} MB) exceeds the 15 MB maximum limit. Please choose a smaller photo.`
      );
      return;
    }

    const nextUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth < MIN_DIM || img.naturalHeight < MIN_DIM) {
        URL.revokeObjectURL(nextUrl);
        setUploadError(
          `Image dimensions (${img.naturalWidth}×${img.naturalHeight}px) are too small. Minimum required is ${MIN_DIM}×${MIN_DIM}px.`
        );
        return;
      }
      if (img.naturalWidth > MAX_DIM || img.naturalHeight > MAX_DIM) {
        URL.revokeObjectURL(nextUrl);
        setUploadError(
          `Image dimensions (${img.naturalWidth}×${img.naturalHeight}px) exceed ${MAX_DIM}px.`
        );
        return;
      }

      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setSelectedFile(file);
      setPreviewUrl(nextUrl);
      setImageDims({ w: img.naturalWidth, h: img.naturalHeight });
      setApiResponse(null);
      setIdempotencyKey(createClientRequestKey());
      trackClientEvent(ERA_EVENTS.PHOTO_UPLOADED, {
        width: img.naturalWidth,
        height: img.naturalHeight,
        mimeType: file.type,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(nextUrl);
      setUploadError(
        `"${file.name}" could not be decoded as a valid portrait image.`
      );
    };
    img.src = nextUrl;
  };

  const clearUpload = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setImageDims(null);
    setUploadError(null);
    setApiResponse(null);
    setIdempotencyKey(createClientRequestKey());
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleGenerateRequest = async () => {
    if (!selectedFile) {
      setUploadError("Please upload a JPG, PNG, or WEBP photograph first.");
      setStep(1);
      return;
    }
    if (!permissionConfirmed) {
      setUploadError(
        "Please confirm likeness upload permission in Step 1 before submitting."
      );
      setStep(1);
      return;
    }

    setIsSubmitting(true);
    setStatusPhase("Validating photograph & building structured prompt...");
    setApiResponse(null);

    try {
      const formData = new FormData();
      formData.append("photo", selectedFile);
      formData.append("styleId", selectedStyle.slug);
      formData.append("aspectRatio", aspectRatio);
      formData.append("intensity", String(intensity));
      formData.append("finish", finish);
      formData.append("permissionConfirmed", "true");
      formData.append("idempotencyKey", idempotencyKey);

      setStatusPhase("Generating transformation via AI image adapter...");
      const res = await fetch("/api/transformations", {
        method: "POST",
        body: formData,
      });

      const payload = (await res.json()) as {
        ok?: boolean;
        code?: string;
        message?: string;
        error?: string;
        retryable?: boolean;
        provider?: string;
        model?: string | null;
        transformationId?: string;
        generatedSignedUrl?: string | null;
        originalSignedUrl?: string | null;
      };

      const message =
        payload.message ||
        payload.error ||
        "Unable to process transformation request.";

      const succeeded = Boolean(res.ok && payload.generatedSignedUrl);

      setApiResponse({
        ok: succeeded,
        code: payload.code,
        message,
        retryable: payload.retryable,
        provider: payload.provider,
        model: payload.model,
        transformationId: payload.transformationId,
        generatedSignedUrl: payload.generatedSignedUrl,
        originalSignedUrl: payload.originalSignedUrl,
      });

      if (user) {
        await refreshAccountData();
      }
      if (succeeded) {
        showToast("Transformation complete");
        setStep(5);
      }
    } catch {
      setApiResponse({
        ok: false,
        code: "NETWORK_ERROR",
        retryable: true,
        message:
          "Network error reaching /api/transformations. No transformation was generated.",
      });
    } finally {
      setIsSubmitting(false);
      setStatusPhase("");
    }
  };

  const handleRetryTransformation = async () => {
    if (!apiResponse?.transformationId) {
      await handleGenerateRequest();
      return;
    }

    setIsSubmitting(true);
    setStatusPhase("Retrying transformation without duplicate charge...");

    try {
      const res = await fetch(
        `/api/transformations/${apiResponse.transformationId}/retry`,
        { method: "POST" }
      );
      const payload = (await res.json()) as {
        ok?: boolean;
        code?: string;
        message?: string;
        error?: string;
        retryable?: boolean;
        provider?: string;
        model?: string | null;
        transformationId?: string;
        generatedSignedUrl?: string | null;
        originalSignedUrl?: string | null;
      };

      const succeeded = Boolean(res.ok && payload.generatedSignedUrl);
      setApiResponse({
        ok: succeeded,
        code: payload.code,
        message:
          payload.message || payload.error || "Retry could not complete.",
        retryable: payload.retryable,
        provider: payload.provider,
        model: payload.model,
        transformationId:
          payload.transformationId ?? apiResponse.transformationId,
        generatedSignedUrl: payload.generatedSignedUrl,
        originalSignedUrl: payload.originalSignedUrl,
      });

      await refreshAccountData();
      if (succeeded) {
        showToast("Retry succeeded");
        setStep(5);
      }
    } catch {
      showToast("Retry failed due to network error");
    } finally {
      setIsSubmitting(false);
      setStatusPhase("");
    }
  };

  const handleDeleteStoredOriginal = async () => {
    if (!apiResponse?.transformationId) return;
    const res = await fetch(
      `/api/transformations/${apiResponse.transformationId}?scope=all`,
      { method: "DELETE" }
    );
    if (res.ok) {
      showToast("Private upload deleted from storage");
      setApiResponse(null);
      await refreshAccountData();
    } else {
      showToast("Unable to delete upload");
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0d] pt-28 pb-24 text-[#f6f4ef] sm:pt-36">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <SectionEyebrow>Create Studio</SectionEyebrow>
            <h1 className="mt-4 font-editorial text-4xl sm:text-6xl">
              Craft your next ERA.
            </h1>
          </div>
          <div className="rounded-full border border-white/10 bg-[#141418] px-4 py-2 font-mono text-xs text-[#e5c99b]">
            {user
              ? `Available: ${credits} credits · Cost: ${selectedStyle.creditCost} cr`
              : `Cost: ${selectedStyle.creditCost} credit(s) · Sign in to generate`}
          </div>
        </div>

        {isChallenge ? (
          <div className="mt-6 flex flex-col justify-between gap-3 rounded-[22px] border border-[#e5c99b]/45 bg-[#e5c99b]/12 px-5 py-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Flame className="mt-0.5 h-5 w-5 shrink-0 text-[#e5c99b]" />
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#e5c99b]">
                  Friend Challenge Accepted
                </p>
                <p className="mt-0.5 text-sm text-[#f6f4ef]">
                  {challengerName
                    ? `@${challengerName.replace(/^@+/, "")} dared you to try `
                    : "You were challenged to try "}
                  <strong>{selectedStyle.name}</strong>. Upload your portrait and
                  reveal your version!
                </p>
              </div>
            </div>
            {sourceShareSlug ? (
              <Link
                href={`/share/${encodeURIComponent(sourceShareSlug)}`}
                className="shrink-0 rounded-full border border-[#e5c99b]/40 px-4 py-1.5 text-xs font-medium text-[#e5c99b] hover:bg-[#e5c99b]/15"
              >
                View Friend&apos;s Result →
              </Link>
            ) : null}
          </div>
        ) : null}

        {/* 5-Step Progress Indicator */}
        <nav
          aria-label="Creation workflow steps"
          className="mt-8 grid grid-cols-5 gap-2 rounded-2xl border border-white/10 bg-[#131317] p-2"
        >
          {STEPS.map((item) => {
            const isActive = step === item.num;
            const isDone =
              (item.num === 1 &&
                Boolean(selectedFile) &&
                permissionConfirmed) ||
              (item.num < step && item.num !== 4);
            const canJump =
              item.num === 1 ||
              (item.num <= 4 &&
                Boolean(selectedFile) &&
                permissionConfirmed) ||
              (item.num === 5 && Boolean(apiResponse));

            return (
              <button
                key={item.num}
                type="button"
                disabled={!canJump}
                onClick={() => canJump && setStep(item.num)}
                className={`flex items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-xs font-medium transition ${
                  isActive
                    ? "bg-[#f6f4ef] text-[#0b0b0d]"
                    : isDone
                    ? "bg-white/8 text-[#e5c99b]"
                    : "text-[#7b7885] disabled:opacity-45"
                }`}
              >
                <span className="font-mono text-[10px]">{item.num}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-8 rounded-[30px] border border-white/10 bg-[#141418] p-5 sm:p-8">
          <AnimatePresence mode="wait">
            {/* STEP 1: UPLOAD PHOTOGRAPH */}
            {step === 1 ? (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
              >
                <h2 className="font-editorial text-3xl">
                  Step 1 · Upload your photograph
                </h2>
                <p className="mt-1 text-sm text-[#9c9aa6]">
                  Supports JPG, PNG, and WEBP (min 256×256px, max 15 MB).
                  Validated server-side via magic bytes and pixel dimensions.
                </p>

                {uploadError ? (
                  <div
                    role="alert"
                    className="mt-5 flex items-start gap-3 rounded-2xl border border-rose-400/35 bg-rose-500/10 p-4 text-sm text-rose-200"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                    <span>{uploadError}</span>
                  </div>
                ) : null}

                <div className="mt-6 grid gap-6 md:grid-cols-12">
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragActive(false);
                      validateAndSetFile(e.dataTransfer.files?.[0]);
                    }}
                    className={`relative flex min-h-[300px] flex-col items-center justify-center rounded-[24px] border-2 border-dashed p-6 text-center transition md:col-span-7 ${
                      dragActive
                        ? "border-[#e5c99b] bg-[#e5c99b]/10"
                        : "border-white/15 bg-[#0e0e12] hover:border-white/30"
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      onChange={(e) => validateAndSetFile(e.target.files?.[0])}
                      className="sr-only"
                      id="era-photo-upload"
                    />
                    <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#e5c99b]">
                      <Upload className="h-6 w-6" />
                    </div>
                    <p className="mt-4 font-editorial text-2xl">
                      Drop your portrait here
                    </p>
                    <p className="mt-1 text-xs text-[#9c9aa6]">
                      JPG, PNG or WEBP · Min 256px · Max 15 MB
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                      {["Even daylight", "Solo portrait", "Eyes clearly visible"].map(
                        (tip) => (
                          <span
                            key={tip}
                            className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-[#9c9aa6]"
                          >
                            {tip}
                          </span>
                        )
                      )}
                    </div>
                    <label
                      htmlFor="era-photo-upload"
                      className="mt-5 cursor-pointer rounded-full bg-[#f6f4ef] px-5 py-2.5 text-xs font-semibold text-[#0b0b0d] transition hover:bg-[#e5c99b] active:scale-[0.98]"
                    >
                      Browse from device
                    </label>
                  </div>

                  {/* Upload Preview Box */}
                  <div className="flex flex-col justify-between rounded-[24px] border border-white/10 bg-[#0e0e12] p-4 md:col-span-5">
                    {previewUrl && selectedFile ? (
                      <>
                        <div className="relative aspect-[3/4] overflow-hidden rounded-[18px] bg-[#141418]">
                          <img
                            src={previewUrl}
                            alt="Uploaded portrait preview"
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={clearUpload}
                            aria-label="Remove uploaded image"
                            className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur-md hover:bg-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="mt-3 flex items-center justify-between text-xs">
                          <div className="min-w-0 pr-2">
                            <p className="truncate font-medium text-[#f6f4ef]">
                              {selectedFile.name}
                            </p>
                            <p className="font-mono text-[11px] text-[#9c9aa6]">
                              {(selectedFile.size / (1024 * 1024)).toFixed(2)}{" "}
                              MB
                              {imageDims
                                ? ` · ${imageDims.w}×${imageDims.h}px`
                                : ""}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 font-mono text-[10px] text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            Ready
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center">
                        <ImagePlus className="h-8 w-8 text-[#5b5963]" />
                        <p className="mt-3 text-sm font-medium text-[#d6d3de]">
                          Upload preview appears here
                        </p>
                        <p className="mt-1 max-w-[220px] text-xs text-[#7b7885]">
                          Stored in private buckets and never used to train AI
                          models.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Mandatory Privacy & Likeness Permission Checkbox */}
                <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-[#0e0e12] p-4 text-xs leading-relaxed text-[#d6d3de]">
                  <input
                    type="checkbox"
                    checked={permissionConfirmed}
                    onChange={(e) => setPermissionConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#e5c99b]"
                  />
                  <span>
                    <strong className="text-[#f6f4ef]">
                      Privacy &amp; Likeness Consent:
                    </strong>{" "}
                    I confirm this photograph is of myself or I have explicit
                    permission from the person depicted to upload and transform
                    it. Uploaded photos are private, deletable at any time, and
                    never used for model training.
                  </span>
                </label>

                <div className="mt-6 flex justify-end">
                  <button
                    type="button"
                    disabled={!selectedFile || !permissionConfirmed}
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#e5c99b] px-6 py-3 text-xs font-semibold text-[#0b0b0d] transition hover:bg-[#edd7b2] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Continue to Select ERA
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            ) : null}

            {/* STEP 2: SELECT TRANSFORMATION */}
            {step === 2 ? (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
              >
                <h2 className="font-editorial text-3xl">
                  Step 2 · Select transformation
                </h2>
                <p className="mt-1 text-sm text-[#9c9aa6]">
                  Choose one of the 10 curated templates. Credit cost varies by
                  visual complexity.
                </p>

                <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
                  {TRANSFORMATIONS.map((style) => {
                    const active = style.id === selectedStyleId;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => {
                          setSelectedStyleId(style.id);
                          setIdempotencyKey(createClientRequestKey());
                          trackClientEvent(ERA_EVENTS.TEMPLATE_SELECTED, {
                            templateSlug: style.slug,
                            templateName: style.name,
                          });
                        }}
                        className={`group relative overflow-hidden rounded-[20px] border p-1.5 text-left transition ${
                          active
                            ? "border-[#e5c99b] bg-[#e5c99b]/15 shadow-[0_0_25px_rgba(229,201,155,0.2)]"
                            : "border-white/10 bg-[#0e0e12] hover:border-white/25"
                        }`}
                      >
                        <div className="relative aspect-[3/4] overflow-hidden rounded-[14px]">
                          <img
                            src={style.image}
                            alt={style.name}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                          <span className="absolute top-2 left-2 rounded-full bg-black/65 px-2 py-0.5 font-mono text-[10px] text-[#e5c99b]">
                            {style.creditCost} cr
                          </span>
                          {active ? (
                            <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#e5c99b] text-[#0b0b0d]">
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          ) : null}
                          <div className="absolute inset-x-2.5 bottom-2.5">
                            <p className="font-editorial text-lg leading-tight text-[#f6f4ef]">
                              {style.name}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 rounded-2xl border border-white/10 bg-[#0e0e12] p-4">
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#e5c99b]">
                        Selected ERA · {selectedStyle.category} ·{" "}
                        {selectedStyle.creditCost} credit(s)
                      </p>
                      <p className="font-editorial text-2xl">
                        {selectedStyle.name} — {selectedStyle.tagline}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#9c9aa6]">
                      {selectedStyle.editorialNote}
                    </span>
                  </div>
                </div>

                <div className="mt-8 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-xs font-medium text-[#f6f4ef] hover:bg-white/5"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#e5c99b] px-6 py-3 text-xs font-semibold text-[#0b0b0d] hover:bg-[#edd7b2]"
                  >
                    Preview Settings
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            ) : null}

            {/* STEP 3: PREVIEW SETTINGS */}
            {step === 3 ? (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
              >
                <h2 className="font-editorial text-3xl">
                  Step 3 · Preview settings
                </h2>
                <p className="mt-1 text-sm text-[#9c9aa6]">
                  Configure framing, creative intensity, and color finish for the
                  prompt engine.
                </p>

                <div className="mt-6 grid gap-8 md:grid-cols-12">
                  <div className="space-y-6 md:col-span-7">
                    <div>
                      <label className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#d6d3de]">
                        <Layers className="h-3.5 w-3.5 text-[#e5c99b]" />
                        Output Framing
                      </label>
                      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {RATIOS.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => {
                              setAspectRatio(r.id);
                              setIdempotencyKey(createClientRequestKey());
                            }}
                            className={`rounded-2xl border px-3 py-2.5 text-xs font-medium transition ${
                              aspectRatio === r.id
                                ? "border-[#e5c99b] bg-[#e5c99b]/15 text-[#f6f4ef]"
                                : "border-white/10 bg-[#0e0e12] text-[#9c9aa6] hover:border-white/25"
                            }`}
                          >
                            {r.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="era-intensity"
                          className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#d6d3de]"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5 text-[#e5c99b]" />
                          Style Shift Intensity
                        </label>
                        <span className="font-mono text-xs text-[#e5c99b]">
                          {intensity}%
                        </span>
                      </div>
                      <input
                        id="era-intensity"
                        type="range"
                        min={35}
                        max={95}
                        step={5}
                        value={intensity}
                        onChange={(e) => {
                          setIntensity(Number(e.target.value));
                          setIdempotencyKey(createClientRequestKey());
                        }}
                        className="mt-3 w-full accent-[#e5c99b]"
                      />
                    </div>

                    <div>
                      <p className="font-mono text-xs uppercase tracking-wider text-[#d6d3de]">
                        Color &amp; Grain Finish
                      </p>
                      <div className="mt-3 grid grid-cols-2 gap-2.5">
                        {FINISHES.map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => {
                              setFinish(f);
                              setIdempotencyKey(createClientRequestKey());
                            }}
                            className={`rounded-2xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                              finish === f
                                ? "border-[#e5c99b] bg-[#e5c99b]/15 text-[#f6f4ef]"
                                : "border-white/10 bg-[#0e0e12] text-[#9c9aa6] hover:border-white/25"
                            }`}
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[24px] border border-white/10 bg-[#0e0e12] p-4 md:col-span-5">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#9c9aa6]">
                      Pre-flight Pairing
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2.5">
                      <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-[#141418]">
                        {previewUrl ? (
                          <img
                            src={previewUrl}
                            alt="Source upload"
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                        <span className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2 py-0.5 font-mono text-[10px] text-white">
                          Your Photo
                        </span>
                      </div>
                      <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-[#141418]">
                        <img
                          src={selectedStyle.image}
                          alt={selectedStyle.name}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-2 left-2 rounded-full bg-[#e5c99b] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0b0b0d]">
                          {selectedStyle.name}
                        </span>
                      </div>
                    </div>
                    <dl className="mt-4 space-y-1.5 border-t border-white/10 pt-3 text-xs">
                      <div className="flex justify-between">
                        <dt className="text-[#9c9aa6]">Aspect Ratio</dt>
                        <dd className="font-mono text-[#f6f4ef]">{aspectRatio}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[#9c9aa6]">Finish</dt>
                        <dd className="font-mono text-[#f6f4ef]">{finish}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-[#9c9aa6]">Template Cost</dt>
                        <dd className="font-mono text-[#e5c99b]">
                          {selectedStyle.creditCost} credit(s)
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>

                <div className="mt-8 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-xs font-medium text-[#f6f4ef] hover:bg-white/5"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#e5c99b] px-6 py-3 text-xs font-semibold text-[#0b0b0d] hover:bg-[#edd7b2]"
                  >
                    Review &amp; Generate
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            ) : null}

            {/* STEP 4: GENERATE TRANSFORMATION */}
            {step === 4 ? (
              <motion.div
                key="step-4"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
              >
                <h2 className="font-editorial text-3xl">
                  Step 4 · Generate transformation
                </h2>
                <p className="mt-1 text-sm text-[#9c9aa6]">
                  Submits your reference photograph to the AI image adapter,
                  stores the output privately, and returns a temporary signed URL.
                </p>

                {!supabaseConfigured ? (
                  <div className="mt-6 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-5 text-xs leading-relaxed text-[#e5c99b]">
                    Backend environment variables are not configured in{" "}
                    <code className="font-mono">.env</code> yet. Configure
                    Supabase and an image provider (free{" "}
                    <code className="font-mono">cloudflare</code> /{" "}
                    <code className="font-mono">huggingface</code> or{" "}
                    <code className="font-mono">openai</code>) to run live image
                    transformations.
                  </div>
                ) : !user ? (
                  <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-white/12 bg-[#0e0e12] p-5 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                      <Lock className="mt-0.5 h-5 w-5 text-[#e5c99b]" />
                      <div>
                        <p className="font-medium text-[#f6f4ef]">
                          Sign in required for private generation
                        </p>
                        <p className="mt-1 text-xs text-[#9c9aa6]">
                          Your uploads and credits are protected by Supabase Auth
                          and Row Level Security.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={buildAuthWithNextHref(
                          "/register",
                          returnToCreateHref,
                          referralCode
                        )}
                        className="shrink-0 rounded-full bg-[#e5c99b] px-5 py-2.5 text-xs font-semibold text-[#0b0b0d]"
                      >
                        Join Free &amp; Continue
                      </Link>
                      <Link
                        href={buildAuthWithNextHref(
                          "/login",
                          returnToCreateHref,
                          referralCode
                        )}
                        className="shrink-0 rounded-full border border-white/15 px-5 py-2.5 text-xs font-medium text-[#f6f4ef] hover:bg-white/5"
                      >
                        Sign in
                      </Link>
                    </div>
                  </div>
                ) : null}

                <div className="mt-6 space-y-6">
                  {isSubmitting ? (
                    <GenerationStage
                      originalPreviewUrl={previewUrl}
                      styleName={selectedStyle.name}
                      aspectRatio={aspectRatio}
                      finish={finish}
                    />
                  ) : (
                    <div className="rounded-[24px] border border-white/10 bg-[#0e0e12] p-6">
                      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
                        <div className="space-y-1.5">
                          <p className="font-mono text-[11px] uppercase tracking-wider text-[#e5c99b]">
                            Generation Brief · {selectedStyle.creditCost}{" "}
                            {selectedStyle.creditCost === 1 ? "credit" : "credits"}
                          </p>
                          <p className="font-editorial text-2xl">
                            {selectedStyle.name} · {aspectRatio} · {finish}
                          </p>
                          <p className="text-xs text-[#9c9aa6]">
                            Source: {selectedFile?.name} ({imageDims?.w}×
                            {imageDims?.h}px) · Intensity: {intensity}%
                          </p>
                          {statusPhase ? (
                            <p className="font-mono text-xs text-[#e5c99b]">
                              {statusPhase}
                            </p>
                          ) : null}
                        </div>

                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={handleGenerateRequest}
                          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#e5c99b] px-6 py-3 text-sm font-semibold text-[#0b0b0d] transition hover:bg-[#edd7b2] active:scale-[0.98] disabled:opacity-60"
                        >
                          <Sparkles className="h-4 w-4" />
                          Generate Transformation
                        </button>
                      </div>

                      {apiResponse ? (
                        <div
                          role="status"
                          className={`mt-6 rounded-2xl border p-5 ${
                            apiResponse.ok
                              ? "border-emerald-400/30 bg-emerald-500/10"
                              : "border-amber-400/30 bg-amber-500/10"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            {apiResponse.ok ? (
                              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                            ) : (
                              <ServerCrash className="mt-0.5 h-5 w-5 shrink-0 text-[#e5c99b]" />
                            )}
                            <div className="flex-1">
                              <p className="font-mono text-xs uppercase tracking-wider text-[#e5c99b]">
                                {apiResponse.code ??
                                  (apiResponse.ok ? "COMPLETED" : "ERROR")}
                                {apiResponse.provider
                                  ? ` · ${apiResponse.provider}${
                                      apiResponse.model
                                        ? ` (${apiResponse.model})`
                                        : ""
                                    }`
                                  : ""}
                              </p>
                              <p className="mt-1.5 text-sm leading-relaxed text-[#f6f4ef]">
                                {apiResponse.message}
                              </p>
                              <div className="mt-3 flex flex-wrap items-center gap-3">
                                {apiResponse.transformationId ? (
                                  <span className="font-mono text-[11px] text-[#9c9aa6]">
                                    ID: {apiResponse.transformationId}
                                  </span>
                                ) : null}
                                {!apiResponse.ok && apiResponse.retryable ? (
                                  <button
                                    type="button"
                                    disabled={isSubmitting}
                                    onClick={handleRetryTransformation}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#e5c99b] px-3.5 py-1.5 text-xs font-semibold text-[#0b0b0d]"
                                  >
                                    <RefreshCw className="h-3 w-3" />
                                    Retry Generation
                                  </button>
                                ) : null}
                                {apiResponse.transformationId ? (
                                  <button
                                    type="button"
                                    onClick={handleDeleteStoredOriginal}
                                    className="inline-flex items-center gap-1 rounded-full border border-rose-400/40 px-3 py-1 text-[11px] text-rose-200 hover:bg-rose-500/20"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                    Delete private upload
                                  </button>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>

                <div className="mt-8 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-xs font-medium text-[#f6f4ef] hover:bg-white/5"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Adjust Settings
                  </button>

                  {apiResponse?.ok ? (
                    <button
                      type="button"
                      onClick={() => setStep(5)}
                      className="inline-flex items-center gap-2 rounded-full bg-[#f6f4ef] px-6 py-3 text-xs font-semibold text-[#0b0b0d] hover:bg-[#e5c99b]"
                    >
                      View Generated Result
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              </motion.div>
            ) : null}

            {/* STEP 5: VIEW AND SHARE RESULT (Real generated output reveal) */}
            {step === 5 ? (
              <motion.div
                key="step-5"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
              >
                {apiResponse?.generatedSignedUrl ? (
                  <TransformationReveal
                    transformationId={apiResponse.transformationId}
                    originalUrl={apiResponse.originalSignedUrl ?? previewUrl}
                    generatedUrl={apiResponse.generatedSignedUrl}
                    templateSlug={selectedStyle.slug}
                    templateName={selectedStyle.name}
                    aspectRatio={aspectRatio}
                    finish={finish}
                    provider={apiResponse.provider}
                    challengerName={isChallenge ? challengerName : null}
                    onTryAnother={() => {
                      setIdempotencyKey(createClientRequestKey());
                      setStep(2);
                    }}
                    onShowToast={showToast}
                  />
                ) : (
                  <div className="rounded-[24px] border border-dashed border-white/12 bg-[#0e0e12] p-10 text-center">
                    <p className="font-editorial text-3xl text-[#f6f4ef]">
                      No generated image available yet
                    </p>
                    <p className="mt-2 text-sm text-[#9c9aa6]">
                      {apiResponse?.message ||
                        "Complete Step 4 to generate your transformation."}
                    </p>
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="mt-5 rounded-full bg-[#e5c99b] px-5 py-2.5 text-xs font-semibold text-[#0b0b0d]"
                    >
                      Return to Generate
                    </button>
                  </div>
                )}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

export default function CreatePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0b0b0d] pt-36 text-center text-sm text-[#9c9aa6]">
          Loading Create Studio...
        </div>
      }
    >
      <CreateWorkflow />
    </Suspense>
  );
}
