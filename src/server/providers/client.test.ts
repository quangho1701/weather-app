import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { clearProviderCache, providerGet } from "./client";

const schema = z.object({ ok: z.boolean() });
const call = () => providerGet("forecast", { latitude: 0 }, schema, 300);
beforeEach(() => { clearProviderCache(); });
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

describe("provider transport", () => {
  it("caches successful responses with original retrieval time and expires them", async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date("2026-12-06T12:00:00Z"));
    const fetcher = vi.fn().mockImplementation(async () => Response.json({ ok: true }));
    vi.stubGlobal("fetch", fetcher);
    const first = await call();
    vi.setSystemTime(new Date("2026-12-06T12:04:00Z"));
    expect(await call()).toEqual(first); expect(fetcher).toHaveBeenCalledTimes(1);
    vi.setSystemTime(new Date("2026-12-06T12:06:00Z"));
    expect((await call()).retrievedAt).not.toBe(first.retrievedAt); expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("retries one transient upstream failure", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(null, { status: 503 })).mockResolvedValueOnce(Response.json({ ok: true }));
    vi.stubGlobal("fetch", fetcher); expect((await call()).value.ok).toBe(true); expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("caps network retries and hides network details", async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error("secret URL and coordinates")); vi.stubGlobal("fetch", fetcher);
    await expect(call()).rejects.toMatchObject({ code: "PROVIDER_UNAVAILABLE", status: 502 }); expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("maps repeated timeouts to 504", async () => {
    const fetcher = vi.fn().mockRejectedValue(new DOMException("Timed out", "TimeoutError")); vi.stubGlobal("fetch", fetcher);
    await expect(call()).rejects.toMatchObject({ code: "PROVIDER_TIMEOUT", status: 504 }); expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("does not retry or cache throttling", async () => {
    const fetcher = vi.fn().mockImplementation(async () => new Response(null, { status: 429 })); vi.stubGlobal("fetch", fetcher);
    await expect(call()).rejects.toMatchObject({ code: "PROVIDER_RATE_LIMITED", status: 503 });
    expect(fetcher).toHaveBeenCalledTimes(1);
    await expect(call()).rejects.toMatchObject({ status: 503 }); expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it.each(["not json", JSON.stringify({ bad: true })])("rejects malformed provider output", async (body) => {
    const fetcher = vi.fn().mockResolvedValue(new Response(body)); vi.stubGlobal("fetch", fetcher);
    await expect(call()).rejects.toMatchObject({ code: "INVALID_PROVIDER_DATA", status: 502 }); expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("does not retry provider 4xx", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 400 })); vi.stubGlobal("fetch", fetcher);
    await expect(call()).rejects.toMatchObject({ status: 502 }); expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
