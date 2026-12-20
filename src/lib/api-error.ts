import { NoTokenError } from "@/lib/data";
import { GitHubError } from "@/lib/github";
import { RateLimitError } from "@/lib/rate-limit";

export const PRIVATE_NO_STORE = "private, no-store";

export function apiFailure(error: unknown) {
  const headers = new Headers({ "Cache-Control": PRIVATE_NO_STORE });
  if (error instanceof RateLimitError || error instanceof GitHubError) {
    if (error.retryAfter) headers.set("Retry-After", String(error.retryAfter));
    return { status: error instanceof RateLimitError ? 429 : error.status, headers, message: error.message };
  }
  if (error instanceof NoTokenError) return { status: 503, headers, message: error.message };
  return null;
}
