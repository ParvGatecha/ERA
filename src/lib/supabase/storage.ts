import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { ApiError } from "@/lib/security/errors";

export const STORAGE_BUCKETS = {
  originals: "era-originals",
  generated: "era-generated",
  avatars: "era-avatars",
} as const;

export function buildOriginalPath(
  userId: string,
  transformationId: string,
  extension: "jpg" | "png" | "webp"
) {
  return `${userId}/${transformationId}.${extension}`;
}

export function buildGeneratedPath(
  userId: string,
  transformationId: string,
  extension: "jpg" | "png" | "webp"
) {
  return `${userId}/${transformationId}.${extension}`;
}

export function buildAvatarPath(
  userId: string,
  extension: "jpg" | "png" | "webp"
) {
  return `${userId}/avatar.${extension}`;
}

export async function uploadPrivateObject(params: {
  bucket: (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS];
  path: string;
  buffer: Buffer;
  contentType: string;
  upsert?: boolean;
}) {
  const admin = createSupabaseAdminClient();
  const { error } = await admin.storage
    .from(params.bucket)
    .upload(params.path, params.buffer, {
      contentType: params.contentType,
      upsert: params.upsert ?? false,
      cacheControl: "3600",
    });

  if (error) {
    throw new ApiError(
      500,
      "STORAGE_UPLOAD_FAILED",
      "Failed to store image in private storage."
    );
  }

  return params.path;
}

export async function createTemporarySignedUrl(params: {
  bucket: (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS];
  path: string | null;
  expiresInSeconds?: number;
  downloadFileName?: string;
}): Promise<string | null> {
  if (!params.path) return null;

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.storage
    .from(params.bucket)
    .createSignedUrl(params.path, params.expiresInSeconds ?? 3600, {
      download: params.downloadFileName,
    });

  if (error || !data?.signedUrl) {
    return null;
  }

  return data.signedUrl;
}

export async function deletePrivateObject(
  bucket: (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS],
  path: string | null
) {
  if (!path) return;
  const admin = createSupabaseAdminClient();
  const { error } = await admin.storage.from(bucket).remove([path]);
  if (error) {
    throw new ApiError(
      500,
      "STORAGE_DELETE_FAILED",
      "Failed to remove image from private storage."
    );
  }
}
