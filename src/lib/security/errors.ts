import { NextResponse } from "next/server";
import { ApiError } from "@/lib/security/api-error";

export { ApiError };

export function errorResponse(
  error: unknown,
  extraHeaders?: Record<string, string>
) {
  if (error instanceof ApiError) {
    return NextResponse.json(
      {
        code: error.code,
        error: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
      {
        status: error.status,
        headers: extraHeaders,
      }
    );
  }

  const message =
    error instanceof Error &&
    (error.message.includes("Missing SUPABASE_URL") ||
      error.message.includes("Missing SUPABASE_"))
      ? error.message
      : "An unexpected server error occurred.";

  const status =
    error instanceof Error &&
    (error.message.includes("Missing SUPABASE_URL") ||
      error.message.includes("Missing SUPABASE_"))
      ? 503
      : 500;

  return NextResponse.json(
    {
      code: status === 503 ? "SUPABASE_NOT_CONFIGURED" : "INTERNAL_ERROR",
      error: message,
    },
    { status, headers: extraHeaders }
  );
}
