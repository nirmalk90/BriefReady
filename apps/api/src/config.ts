import { z } from "zod";
import { defaultMaxLength } from "../../../packages/shared/src/schema";
const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  AI_PROVIDER: z.enum(["gemini", "openai"]).default("gemini"),
  AI_MODEL: z.string().trim().default(""),
  GEMINI_API_KEY: z.string().trim().default(""),
  OPENAI_API_KEY: z.string().trim().default(""),
  MAX_REQUEST_LENGTH: z.coerce.number().int().min(10).max(50000).default(defaultMaxLength),
  AI_TIMEOUT_MS: z.coerce.number().int().min(100).max(45000).default(15000),
  ENABLE_RULE_BASED_FALLBACK: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().min(1).max(1000).default(24),
  ALLOWED_ORIGINS: z
    .string()
    .default("")
    .transform((s) =>
      s
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
    ),
});
export function readConfig(env: Record<string, unknown>) {
  const config = envSchema.parse(env);
  const key = config.AI_PROVIDER === "gemini" ? config.GEMINI_API_KEY : config.OPENAI_API_KEY;
  if (
    config.ALLOWED_ORIGINS.some((o) => {
      try {
        return new URL(o).origin !== o;
      } catch {
        return true;
      }
    })
  )
    throw new Error("ALLOWED_ORIGINS must contain exact origins.");
  if (!(key && config.AI_MODEL) && !config.ENABLE_RULE_BASED_FALLBACK)
    throw new Error("Configure a model and its server-side provider key or enable the fallback.");
  return { ...config, key, providerReady: Boolean(key && config.AI_MODEL) };
}
export type Config = ReturnType<typeof readConfig>;
