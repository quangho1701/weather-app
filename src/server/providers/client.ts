import "server-only";
import { z } from "zod";
import { AppError } from "../errors";

const ENDPOINTS = {
  air: "https://air-quality-api.open-meteo.com/v1/air-quality",
  geocoding: "https://geocoding-api.open-meteo.com/v1/search",
  forecast: "https://api.open-meteo.com/v1/forecast",
  archive: "https://archive-api.open-meteo.com/v1/archive",
} as const;
type Entry = { value: unknown; retrievedAt: string; expires: number };
const cache = new Map<string, Entry>();
const MAX_ENTRIES = 256;
export function clearProviderCache() { cache.clear(); }

export async function providerGet<T>(
  endpoint: keyof typeof ENDPOINTS, params: Record<string, string | number>, schema: z.ZodType<T>, ttlSeconds: number, bypassCache = false,
): Promise<{ value: T; retrievedAt: string }> {
  const url = new URL(ENDPOINTS[endpoint]);
  for (const key of Object.keys(params).sort()) url.searchParams.set(key, String(params[key]));
  const key = url.toString();
  const cached = cache.get(key);
  if (!bypassCache && cached && cached.expires > Date.now()) return { value: schema.parse(cached.value), retrievedAt: cached.retrievedAt };
  cache.delete(key);

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000) });
      if (response.status === 429) throw new AppError("PROVIDER_RATE_LIMITED", "Weather service is busy. Please try again shortly.", 503);
      if (!response.ok) {
        if (response.status >= 500 && attempt === 0) { await response.body?.cancel(); continue; }
        throw new AppError("PROVIDER_UNAVAILABLE", "Weather service is temporarily unavailable. Please retry.", 502);
      }
      let raw: unknown;
      try { raw = await response.json(); } catch (error) {
        if (error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name)) throw error;
        throw new AppError("INVALID_PROVIDER_DATA", "Weather service returned unreadable data. Please retry.", 502);
      }
      const result = schema.safeParse(raw);
      if (!result.success) throw new AppError("INVALID_PROVIDER_DATA", "Weather service returned incomplete or invalid data. Please retry.", 502);
      const retrievedAt = new Date().toISOString();
      if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value!);
      cache.set(key, { value: result.data, retrievedAt, expires: Date.now() + ttlSeconds * 1000 });
      return { value: result.data, retrievedAt };
    } catch (error) {
      if (error instanceof AppError) throw error;
      const timeout = error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name);
      if (attempt === 0) continue;
      throw new AppError(timeout ? "PROVIDER_TIMEOUT" : "PROVIDER_UNAVAILABLE",
        timeout ? "Weather service took too long. Please retry." : "Could not reach the weather service. Please retry.", timeout ? 504 : 502);
    }
  }
  throw new AppError("PROVIDER_UNAVAILABLE", "Weather service is unavailable.", 502);
}
