import { expect, it } from "vitest";
import { addDays, localToday } from "@/lib/dates";
import { searchLocations } from "@/server/services/locations";
import { getTemperatureRange, getWeather } from "@/server/services/weather";

// Explicitly opt in with npm run test:live. Real network; never run in normal CI.
it("retrieves real search, five-day weather, historical and crossing-range temperatures", async () => {
  const locations = await searchLocations("Indianapolis");
  const location = locations.find((item) => item.input.kind === "place" && item.input.id === 4259418);
  expect(location).toBeDefined();
  const weather = await getWeather(location!.input);
  expect(weather.forecast).toHaveLength(5);
  expect(weather.location.timezone).toBeTruthy();
  const archive = await getTemperatureRange(location!.input, { startDate: "2025-06-01", endDate: "2025-06-02" });
  expect(archive.daily).toHaveLength(2); expect(archive.daily[0].source).toBe("historical");
  const today = localToday(weather.location.timezone);
  const mixed = await getTemperatureRange(location!.input, { startDate: addDays(today, -8), endDate: addDays(today, 1) });
  expect(mixed.daily).toHaveLength(10);
  expect(new Set(mixed.daily.map((row) => row.source))).toEqual(new Set(["historical", "recent-model", "forecast"]));
  const coordinates = await getWeather({ kind: "coordinates", latitude: 0, longitude: 0 });
  expect(coordinates.forecast).toHaveLength(5);
  const postal = await searchLocations("02108"); expect(postal.length).toBeGreaterThan(0);
});
