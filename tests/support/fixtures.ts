import { addDays, datesBetween } from "@/lib/dates";

export const TODAY = "2026-12-06";
export const NOW = new Date("2026-12-06T17:00:00Z");
export const coordinateInput = { kind: "coordinates", latitude: 39.7684, longitude: -86.1581 } as const;
export const placeInput = { kind: "place", query: "Indianapolis", id: 4259418 } as const;
export const geocodingFixture = { results: [
  { id: 4259418, name: "Indianapolis", latitude: 39.7684, longitude: -86.1581, timezone: "America/Indiana/Indianapolis", admin1: "Indiana", country: "United States" },
  { id: 4539335, name: "Indianapolis", latitude: 35.55, longitude: -98.86, timezone: "America/Chicago", admin1: "Oklahoma", country: "United States" },
] };
export function dashboardFixture(today = TODAY) {
  return { timezone: "America/Indiana/Indianapolis", current: {
    time: `${today}T12:00`, temperature_2m: 12, apparent_temperature: 10,
    relative_humidity_2m: 60, weather_code: 3, wind_speed_10m: 15,
  }, daily: {
    time: datesBetween(today, addDays(today, 4)), temperature_2m_min: [4, 5, 6, 7, 8],
    temperature_2m_max: [14, 15, 16, 17, 18], weather_code: [3, 0, 1, 61, 3],
    precipitation_probability_max: [10, 20, 30, 80, 10], wind_speed_10m_max: [15, 20, 25, 30, 10],
  } };
}
export function temperatureFixture(start: string, end: string) {
  const time = datesBetween(start, end);
  return { timezone: "America/Indiana/Indianapolis", daily: { time,
    temperature_2m_min: time.map(() => 2) as (number | null)[],
    temperature_2m_max: time.map(() => 12) as (number | null)[],
    temperature_2m_mean: time.map(() => 7) as (number | null)[],
  } };
}
