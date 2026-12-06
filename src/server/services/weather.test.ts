import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearProviderCache } from "../providers/client";
import { getTemperatureRange, getWeather } from "./weather";
import { resolveLocation, searchLocations } from "./locations";
import { coordinateInput, dashboardFixture, geocodingFixture, NOW, placeInput, temperatureFixture } from "../../../tests/support/fixtures";

beforeEach(() => { clearProviderCache(); });
afterEach(() => { vi.unstubAllGlobals(); });
function mockProvider() {
  const fetcher = vi.fn(async (input: URL) => {
    const url = new URL(input);
    if (url.hostname.startsWith("geocoding")) return Response.json(geocodingFixture);
    if (url.searchParams.has("current")) return Response.json(dashboardFixture());
    const start = url.searchParams.get("start_date") ?? "2026-12-06";
    return Response.json(temperatureFixture(start, url.searchParams.get("end_date") ?? start));
  });
  vi.stubGlobal("fetch", fetcher); return fetcher;
}

describe("location and weather services", () => {
  it("keeps ambiguous places distinct and requires the selected ID", async () => {
    mockProvider(); const choices = await searchLocations("Indianapolis");
    expect(choices).toHaveLength(2); expect(choices[0].name).toContain("Indiana"); expect(choices[1].name).toContain("Oklahoma");
    expect((await resolveLocation({ ...placeInput, id: 4539335 })).latitude).toBe(35.55);
    await expect(resolveLocation({ ...placeInput, id: 999 })).rejects.toMatchObject({ code: "LOCATION_NOT_FOUND" });
  });
  it("returns empty choices for no results", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ generationtime_ms: 1 })));
    expect(await searchLocations("zzzzzzzzzzz")).toEqual([]);
  });
  it("resolves coordinates without a geocoding call", async () => {
    const fetcher = mockProvider(); expect(await searchLocations("0, 0")).toHaveLength(1); expect(fetcher).not.toHaveBeenCalled();
  });
  it("normalizes current weather and five local dates", async () => {
    mockProvider(); const result = await getWeather(coordinateInput, NOW);
    expect(result.forecast).toHaveLength(5); expect(result.current.temperatureC).toBe(12);
    expect(result.location.timezone).toBe("America/Indiana/Indianapolis"); expect(result.dateBounds.latest).toBe("2026-12-12");
  });
  it("preserves null optional values instead of turning them into zero", async () => {
    const fixture = dashboardFixture(); const raw = { ...fixture, current: { ...fixture.current, temperature_2m: null } };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(raw)));
    expect((await getWeather(coordinateInput, NOW)).current.temperatureC).toBeNull();
  });
  it("rejects mismatched provider arrays", async () => {
    const raw = dashboardFixture(); raw.daily.weather_code.pop();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(raw)));
    await expect(getWeather(coordinateInput, NOW)).rejects.toMatchObject({ code: "INVALID_PROVIDER_DATA" });
  });
  it("refreshes a cached forecast when the destination crosses midnight", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json(dashboardFixture("2026-12-05")))
      .mockResolvedValueOnce(Response.json(dashboardFixture("2026-12-06")));
    vi.stubGlobal("fetch", fetcher);
    await getWeather(coordinateInput, new Date("2026-12-06T04:59:00Z"));
    const result = await getWeather(coordinateInput, new Date("2026-12-06T05:01:00Z"));
    expect(result.forecast[0].date).toBe("2026-12-06"); expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("rejects incorrect forecast day coverage even when all arrays have the same length", async () => {
    const raw = dashboardFixture(); raw.daily.time[2] = raw.daily.time[1];
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(raw)));
    await expect(getWeather(coordinateInput, NOW)).rejects.toMatchObject({ code: "INCOMPLETE_WEATHER" });
  });
  it("resolves a coordinate range's time zone without requiring current conditions", async () => {
    const fetcher = mockProvider(); const result = await getTemperatureRange(coordinateInput,
      { startDate: "2025-06-01", endDate: "2025-06-02" }, NOW);
    expect(result.location.timezone).toBe("America/Indiana/Indianapolis");
    expect(fetcher.mock.calls.every(([url]) => !url.searchParams.has("current"))).toBe(true);
  });
  it.each([
    ["2025-06-01", "2025-06-02", ["historical", "historical"]],
    ["2026-12-04", "2026-12-05", ["recent-model", "recent-model"]],
    ["2026-12-06", "2026-12-07", ["forecast", "forecast"]],
    ["2026-11-29", "2026-11-30", ["historical", "recent-model"]],
  ])("retrieves and classifies %s to %s", async (startDate, endDate, sources) => {
    const fetcher = mockProvider(); const result = await getTemperatureRange(placeInput, { startDate, endDate }, NOW);
    expect(result.daily.map((day) => day.source)).toEqual(sources);
    expect(result.daily[0].minimumC).toBe(2); expect(result.daily[1].date).toBe(endDate);
    const archiveCalls = fetcher.mock.calls.map(([url]) => new URL(url)).filter((url) => url.hostname.startsWith("archive"));
    for (const url of archiveCalls) expect(url.searchParams.get("models")).toBe("era5");
  });
  it("rejects null, inverted, duplicate, or missing daily temperatures", async () => {
    for (const failure of ["null", "inverted", "duplicate", "missing"]) {
      clearProviderCache(); const raw = temperatureFixture("2025-06-01", "2025-06-02");
      if (failure === "null") raw.daily.temperature_2m_mean[0] = null;
      if (failure === "inverted") raw.daily.temperature_2m_min[0] = 20;
      if (failure === "duplicate") raw.daily.time[1] = raw.daily.time[0];
      if (failure === "missing") raw.daily.time.pop();
      vi.stubGlobal("fetch", vi.fn(async (url: URL) => Response.json(url.hostname.startsWith("geocoding") ? geocodingFixture : raw)));
      await expect(getTemperatureRange(placeInput, { startDate: "2025-06-01", endDate: "2025-06-02" }, NOW)).rejects.toMatchObject({ status: 502 });
    }
  });
  it("rejects invalid calendar dates before any provider call", async () => {
    const fetcher = mockProvider(); await expect(getTemperatureRange(coordinateInput, { startDate: "2026-02-30", endDate: "2026-03-01" }, NOW)).rejects.toThrow();
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("rejects dates beyond the destination forecast boundary", async () => {
    mockProvider(); await expect(getTemperatureRange(placeInput, { startDate: "2026-12-13", endDate: "2026-12-13" }, NOW)).rejects.toMatchObject({ code: "INVALID_DATE_RANGE", status: 400 });
  });
});
