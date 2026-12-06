import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as locations } from "@/app/api/locations/route";
import { GET as weather } from "@/app/api/weather/route";
import { errorResponse } from "@/server/errors";
import { clearProviderCache } from "@/server/providers/client";
import { dashboardFixture, geocodingFixture, NOW } from "../support/fixtures";

beforeEach(() => { clearProviderCache(); vi.useFakeTimers(); vi.setSystemTime(NOW); });
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
const request = (path: string) => new Request(`http://localhost${path}`);
describe("REST route contracts", () => {
  it("returns normalized choices and no browser cache", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(geocodingFixture)));
    const response = await locations(request("/api/locations?q=Indianapolis"));
    expect(response.status).toBe(200); expect(response.headers.get("Cache-Control")).toBe("no-store");
    const body = await response.json(); expect(body.data.locations).toHaveLength(2);
    expect(body.data.locations[0].input).toEqual({ kind: "place", query: "Indianapolis", id: 4259418 });
  });
  it.each(["", "?q=", "?q=a", "?q=Paris&q=London", "?q=Paris&extra=1"])("rejects invalid search parameters %s", async (query) => {
    const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    const response = await locations(request(`/api/locations${query}`));
    expect(response.status).toBe(400); expect((await response.json()).error.code).toBe("INVALID_INPUT"); expect(fetcher).not.toHaveBeenCalled();
  });
  it("exposes current and five-day weather for coordinates", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(dashboardFixture())));
    const response = await weather(request("/api/weather?kind=coordinates&latitude=39.7684&longitude=-86.1581"));
    expect(response.status).toBe(200); const body = await response.json();
    expect(body.data.forecast).toHaveLength(5); expect(body.data.current.temperatureC).toBe(12);
  });
  it("does not trust a place ID outside its query results", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(geocodingFixture)));
    const response = await weather(request("/api/weather?kind=place&query=Indianapolis&id=999"));
    expect(response.status).toBe(404); expect((await response.json()).error.code).toBe("LOCATION_NOT_FOUND");
  });
  it("maps upstream throttling to an actionable 503", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 429 })));
    const response = await locations(request("/api/locations?q=Paris"));
    expect(response.status).toBe(503); expect((await response.json()).error.code).toBe("PROVIDER_RATE_LIMITED");
  });
  it("never leaks unexpected exception messages or stacks", async () => {
    const response = errorResponse(new Error("postgres://secret-password/private-coordinates"));
    expect(response.status).toBe(500); expect(await response.text()).not.toContain("secret-password");
  });
});
