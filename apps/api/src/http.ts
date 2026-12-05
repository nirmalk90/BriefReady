import { healthSchema, inputSchema, minLength } from "../../../packages/shared/src/schema";
import { analyze } from "./analysis";
import type { Config } from "./config";
import type { ProviderCall } from "./providers";

export const securityHeaders: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "SAMEORIGIN",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'",
};
class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public retryable = false,
  ) {
    super(message);
  }
}
async function readBody(request: Request, limit: number) {
  if (Number(request.headers.get("content-length")) > limit)
    throw new ApiError(413, "BODY_TOO_LARGE", "The request is too large.");
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError(400, "INVALID_INPUT", "Provide a request in a JSON object.");
  let text = "",
    size = 0;
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new ApiError(413, "BODY_TOO_LARGE", "The request is too large.");
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(400, "INVALID_JSON", "The request body must be valid JSON.");
  } finally {
    reader.releaseLock();
  }
}
export function createApi(config: Config, provider?: ProviderCall) {
  const buckets = new Map<string, { count: number; until: number }>();
  let lastCleanup = 0;
  return async (request: Request, clientKey: string) => {
    const url = new URL(request.url),
      origin = request.headers.get("origin");
    const headers = new Headers({
      ...securityHeaders,
      "Cache-Control": "no-store",
      "Content-Type": "application/json; charset=utf-8",
      Vary: "Origin",
    });
    const json = (value: unknown, status = 200) =>
      new Response(JSON.stringify(value), { status, headers });
    try {
      if (origin && origin !== url.origin && !config.ALLOWED_ORIGINS.includes(origin))
        throw new ApiError(403, "ORIGIN_DENIED", "This origin is not allowed to use the API.");
      if (origin) headers.set("Access-Control-Allow-Origin", origin);
      if (request.method === "OPTIONS") {
        headers.set("Access-Control-Allow-Headers", "Content-Type");
        headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        return new Response(null, { status: 204, headers });
      }
      if (url.pathname === "/api/health" && request.method === "GET")
        return json(
          healthSchema.parse({
            status: "ok",
            provider: config.providerReady ? config.AI_PROVIDER : null,
            maxRequestLength: config.MAX_REQUEST_LENGTH,
            fallbackEnabled: config.ENABLE_RULE_BASED_FALLBACK,
          }),
        );
      if (url.pathname !== "/api/analyze")
        throw new ApiError(404, "NOT_FOUND", "API endpoint not found.");
      if (request.method !== "POST") {
        headers.set("Allow", "POST, OPTIONS");
        throw new ApiError(405, "METHOD_NOT_ALLOWED", "Use POST to analyze a request.");
      }
      const now = Date.now();
      if (now - lastCleanup > 60000) {
        for (const [key, b] of buckets) if (b.until <= now) buckets.delete(key);
        lastCleanup = now;
      }
      const bucket = buckets.get(clientKey);
      if (bucket && bucket.until > now && bucket.count >= config.RATE_LIMIT_PER_MINUTE) {
        headers.set("Retry-After", String(Math.ceil((bucket.until - now) / 1000)));
        throw new ApiError(
          429,
          "RATE_LIMITED",
          "Too many reviews. Please retry in a minute.",
          true,
        );
      }
      if (bucket && bucket.until > now) bucket.count++;
      else buckets.set(clientKey, { count: 1, until: now + 60000 });
      if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json")
        throw new ApiError(415, "CONTENT_TYPE", "Send the request as application/json.");
      const body = await readBody(request, config.MAX_REQUEST_LENGTH * 6 + 1024);
      const parsed = inputSchema(config.MAX_REQUEST_LENGTH).safeParse(body);
      if (!parsed.success)
        throw new ApiError(
          400,
          "INVALID_INPUT",
          `Enter a project request between ${minLength} and ${config.MAX_REQUEST_LENGTH.toLocaleString("en-US")} characters.`,
        );
      return json(await analyze(parsed.data.request, config, provider));
    } catch (e) {
      const err =
        e instanceof ApiError
          ? e
          : new ApiError(
              503,
              "ANALYSIS_UNAVAILABLE",
              "The analysis service is temporarily unavailable. Your request is still here. Please try again.",
              true,
            );
      return json(
        { error: { code: err.code, message: err.message, retryable: err.retryable } },
        err.status,
      );
    }
  };
}
