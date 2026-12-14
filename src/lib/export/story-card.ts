"use client";

import { buildInstagramStoryCaption } from "@/lib/viral/challenge";

export interface StoryExportOptions {
  transformedImageUrl: string;
  originalImageUrl?: string | null;
  templateName: string;
  aspectLabel?: string;
  format: "story" | "square" | "comparison";
  includeOriginalInset?: boolean;
  referralCode?: string | null;
  challengerName?: string | null;
  isChallenge?: boolean;
}

export interface ShareOrDownloadCardResult {
  method: "native-file-share" | "download";
  captionCopied: boolean;
}

async function loadCorsImage(src: string): Promise<HTMLImageElement> {
  const img = new window.Image();
  if (!src.startsWith("blob:") && !src.startsWith("data:")) {
    img.crossOrigin = "anonymous";
  }
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Could not load image for export."));
    img.src = src;
  });
  return img;
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const scale = Math.max(w / img.width, h / img.height);
  const drawW = img.width * scale;
  const drawH = img.height * scale;
  ctx.drawImage(img, x + (w - drawW) / 2, y + (h - drawH) / 2, drawW, drawH);
}

function drawBadgePill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  bgColor: string,
  textColor: string
) {
  ctx.save();
  ctx.font = "600 18px monospace";
  const metrics = ctx.measureText(text);
  const pillW = Math.ceil(metrics.width) + 32;
  const pillH = 38;

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(x, y, pillW, pillH, 19);
  ctx.fill();

  ctx.fillStyle = textColor;
  ctx.fillText(text, x + 16, y + 25);
  ctx.restore();
}

function drawStoryWatermarkFooter(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  padX: number,
  options: StoryExportOptions
) {
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, height - 156);
  ctx.lineTo(width - padX, height - 156);
  ctx.stroke();

  ctx.fillStyle = "#e5c99b";
  ctx.font = "400 44px Georgia, serif";
  ctx.fillText("ERA", padX, height - 90);

  const refTag = options.referralCode?.trim().toUpperCase();
  const handle = options.challengerName?.trim().replace(/^@+/, "");

  const rightLineTop = options.isChallenge
    ? handle
      ? `FRIEND CHALLENGE · @${handle.toUpperCase()}`
      : "FRIEND CHALLENGE · YOUR TURN"
    : "MADE WITH ERA · DISCOVER YOUR ERA";

  ctx.fillStyle = "rgba(246, 244, 239, 0.8)";
  ctx.font = "600 20px monospace";
  ctx.textAlign = "right";
  ctx.fillText(rightLineTop, width - padX, height - 104);

  ctx.fillStyle = "rgba(229, 201, 155, 0.85)";
  ctx.font = "500 18px monospace";
  ctx.fillText(
    refTag ? `INVITE CODE · ${refTag}` : "ERA STUDIO · TRY YOUR VERSION",
    width - padX,
    height - 74
  );
  ctx.textAlign = "left";
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates an editorial Instagram Story (1080x1920), Split Before/After Comparison
 * Story (1080x1920), or Square (1080x1080) JPEG with ERA branding and watermark.
 */
export async function renderEraExportCard(
  options: StoryExportOptions
): Promise<Blob> {
  const isVertical = options.format === "story" || options.format === "comparison";
  const width = 1080;
  const height = isVertical ? 1920 : 1080;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");

  const mainImg = await loadCorsImage(options.transformedImageUrl);
  const origImg =
    options.includeOriginalInset && options.originalImageUrl
      ? await loadCorsImage(options.originalImageUrl).catch(() => null)
      : null;

  // Deep charcoal editorial backdrop
  ctx.fillStyle = "#0b0b0d";
  ctx.fillRect(0, 0, width, height);

  if (options.format === "comparison" && origImg) {
    // Split Before / After Story Layout (owner-only comparison)
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, width - 72, height - 72);

    const padX = 76;
    ctx.fillStyle = "#e5c99b";
    ctx.font = "600 24px system-ui, -apple-system, sans-serif";
    ctx.fillText("ERA · BEFORE & AFTER", padX, 118);

    ctx.fillStyle = "rgba(246, 244, 239, 0.6)";
    ctx.font = "500 20px monospace";
    ctx.textAlign = "right";
    ctx.fillText(options.aspectLabel || "COMPARISON", width - padX, 118);
    ctx.textAlign = "left";

    const panelW = width - padX * 2;
    const beforeY = 166;
    const beforeH = 560;
    const gap = 28;
    const afterY = beforeY + beforeH + gap;
    const afterH = 740;

    // Top: Original Portrait
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(padX, beforeY, panelW, beforeH, 30);
    ctx.clip();
    drawCover(ctx, origImg, padX, beforeY, panelW, beforeH);
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(padX, beforeY, panelW, beforeH, 30);
    ctx.stroke();

    drawBadgePill(
      ctx,
      "BEFORE · ORIGINAL",
      padX + 24,
      beforeY + 24,
      "rgba(11, 11, 13, 0.8)",
      "#f6f4ef"
    );

    // Bottom: Transformed Portrait
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(padX, afterY, panelW, afterH, 30);
    ctx.clip();
    drawCover(ctx, mainImg, padX, afterY, panelW, afterH);

    const vig = ctx.createLinearGradient(0, afterY + afterH - 220, 0, afterY + afterH);
    vig.addColorStop(0, "rgba(11,11,13,0)");
    vig.addColorStop(1, "rgba(11,11,13,0.78)");
    ctx.fillStyle = vig;
    ctx.fillRect(padX, afterY + afterH - 220, panelW, 220);
    ctx.restore();

    ctx.strokeStyle = "rgba(229,201,155,0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(padX, afterY, panelW, afterH, 30);
    ctx.stroke();

    drawBadgePill(
      ctx,
      `AFTER · ${options.templateName.toUpperCase()}`,
      padX + 24,
      afterY + 24,
      "#e5c99b",
      "#0b0b0d"
    );

    // Title band
    ctx.fillStyle = "#f6f4ef";
    ctx.font = "400 58px Georgia, serif";
    ctx.fillText(options.templateName, padX, afterY + afterH + 92);

    ctx.fillStyle = "#9c9aa6";
    ctx.font = "400 26px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      options.isChallenge
        ? "Accept the challenge and discover your own ERA."
        : "One photo. Multiple universes. Discover your ERA.",
      padX,
      afterY + afterH + 142
    );

    drawStoryWatermarkFooter(ctx, width, height, padX, options);
  } else if (isVertical) {
    // Editorial 9:16 Instagram Story Layout
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, width - 72, height - 72);

    const padX = 76;
    const cardY = 220;
    const cardW = width - padX * 2;
    const cardH = Math.round(cardW * (4 / 3));

    // Top masthead
    ctx.fillStyle = "#e5c99b";
    ctx.font = "600 24px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      options.isChallenge ? "ERA · FRIEND CHALLENGE" : "ERA · EDITION",
      padX,
      122
    );

    ctx.fillStyle = "rgba(246, 244, 239, 0.6)";
    ctx.font = "500 22px monospace";
    ctx.textAlign = "right";
    ctx.fillText(options.aspectLabel || "STORY 9:16", width - padX, 122);
    ctx.textAlign = "left";

    // Main portrait frame
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(padX, cardY, cardW, cardH, 34);
    ctx.clip();
    drawCover(ctx, mainImg, padX, cardY, cardW, cardH);

    const vig = ctx.createLinearGradient(0, cardY + cardH - 220, 0, cardY + cardH);
    vig.addColorStop(0, "rgba(11,11,13,0)");
    vig.addColorStop(1, "rgba(11,11,13,0.72)");
    ctx.fillStyle = vig;
    ctx.fillRect(padX, cardY + cardH - 220, cardW, 220);
    ctx.restore();

    if (options.isChallenge) {
      drawBadgePill(
        ctx,
        "CAN YOU BEAT THIS ERA?",
        padX + 24,
        cardY + cardH - 64,
        "#e5c99b",
        "#0b0b0d"
      );
    }

    // Optional private Before inset pill (never used on public share pages)
    if (origImg) {
      const insetW = 164;
      const insetH = 216;
      const insetX = width - padX - insetW - 24;
      const insetY = cardY + 24;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(insetX, insetY, insetW, insetH, 20);
      ctx.clip();
      drawCover(ctx, origImg, insetX, insetY, insetW, insetH);
      ctx.restore();

      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(insetX, insetY, insetW, insetH, 20);
      ctx.stroke();

      ctx.fillStyle = "rgba(11,11,13,0.75)";
      ctx.beginPath();
      ctx.roundRect(insetX + 12, insetY + insetH - 38, 88, 26, 13);
      ctx.fill();
      ctx.fillStyle = "#f6f4ef";
      ctx.font = "600 14px monospace";
      ctx.fillText("BEFORE", insetX + 24, insetY + insetH - 20);
    }

    // Editorial title & tagline below portrait
    ctx.fillStyle = "#f6f4ef";
    ctx.font = "400 72px Georgia, serif";
    ctx.fillText(options.templateName, padX, cardY + cardH + 124);

    ctx.fillStyle = "#9c9aa6";
    ctx.font = "400 28px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      options.isChallenge
        ? "Tag a friend to try this exact ERA transformation."
        : "Discover the versions of yourself you haven't met yet.",
      padX,
      cardY + cardH + 178
    );

    drawStoryWatermarkFooter(ctx, width, height, padX, options);
  } else {
    // 1080x1080 Square Export with ERA watermark
    drawCover(ctx, mainImg, 0, 0, width, height);

    const grad = ctx.createLinearGradient(0, height - 290, 0, height);
    grad.addColorStop(0, "rgba(11,11,13,0)");
    grad.addColorStop(1, "rgba(11,11,13,0.92)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, height - 290, width, 290);

    const refSuffix = options.referralCode?.trim().toUpperCase()
      ? ` · CODE ${options.referralCode.trim().toUpperCase()}`
      : "";

    ctx.fillStyle = "#e5c99b";
    ctx.font = "600 22px monospace";
    ctx.fillText(`MADE WITH ERA${refSuffix}`, 56, height - 104);

    ctx.fillStyle = "#f6f4ef";
    ctx.font = "400 54px Georgia, serif";
    ctx.fillText(options.templateName, 56, height - 46);

    ctx.fillStyle = "rgba(229, 201, 155, 0.92)";
    ctx.font = "400 38px Georgia, serif";
    ctx.textAlign = "right";
    ctx.fillText("ERA", width - 56, height - 48);
    ctx.textAlign = "left";
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Could not encode export image.")),
      "image/jpeg",
      0.92
    );
  });
}

/**
 * Exports an ERA card and invokes the native Web Share Sheet (with attached image file,
 * enabling direct Instagram Stories sharing on mobile) when requested & supported,
 * or falls back cleanly to downloading the card + copying an Instagram Story caption.
 */
export async function shareOrDownloadEraCard(
  options: StoryExportOptions & {
    filename: string;
    preferNativeFileShare?: boolean;
    shareUrl?: string | null;
  }
): Promise<ShareOrDownloadCardResult> {
  const blob = await renderEraExportCard(options);
  const caption = buildInstagramStoryCaption({
    templateName: options.templateName,
    shareUrl: options.shareUrl,
    referralCode: options.referralCode,
    isChallenge: options.isChallenge,
  });

  if (options.preferNativeFileShare && typeof navigator !== "undefined") {
    const file = new File([blob], options.filename, { type: "image/jpeg" });
    const shareData: ShareData = {
      files: [file],
      title: `${options.templateName} — ERA`,
      text: caption,
    };
    const canShareFiles =
      typeof navigator.canShare === "function" && navigator.canShare(shareData);

    if (canShareFiles && typeof navigator.share === "function") {
      try {
        await navigator.share(shareData);
        return { method: "native-file-share", captionCopied: false };
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return { method: "native-file-share", captionCopied: false };
        }
        // Fall through to clean download
      }
    }
  }

  triggerBlobDownload(blob, options.filename);
  let captionCopied = false;
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    captionCopied = await navigator.clipboard
      .writeText(caption)
      .then(() => true)
      .catch(() => false);
  }

  return { method: "download", captionCopied };
}
