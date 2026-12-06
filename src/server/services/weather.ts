import "server-only";
import type { z } from "zod";
import { dateBounds, datesBetween, localToday, splitRange, validateRange } from "@/lib/dates";
import { rangeSchema } from "@/lib/validation";
import type { ForecastDay, TemperatureDay } from "@/lib/weather-types";
import { AppError } from "../errors";
import { providerGet } from "../providers/client";
import { dashboardSchema, temperatureSchema } from "../providers/schemas";
import { resolveLocation } from "./locations";

export async function getWeather(input: unknown, now = new Date()) {
  const location = await resolveLocation(input);
  const params = {
    latitude: location.latitude, longitude: location.longitude, timezone: location.timezone ?? "auto",
    current: "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m",
    daily: "temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max,wind_speed_10m_max",
    forecast_days: 5, temperature_unit: "celsius", wind_speed_unit: "kmh",
  };
  let result = await providerGet("forecast", params, dashboardSchema, 300);
  // A five-minute cache may straddle midnight in the destination. Refresh the
  // provider once rather than showing yesterday or failing until cache expiry.
  if (result.value.daily.time[0] < localToday(result.value.timezone, now)) {
    result = await providerGet("forecast", params, dashboardSchema, 300, true);
  }
  const { value, retrievedAt } = result;
  if (location.timezone && value.timezone !== location.timezone) {
    throw new AppError("INVALID_PROVIDER_DATA", "Weather service returned an unexpected time zone. Please retry.", 502);
  }
  const today = localToday(value.timezone, now);
  const expected = datesBetween(today, dateBounds(today).defaultEnd);
  if (value.daily.time.join() !== expected.join()) throw new AppError("INCOMPLETE_WEATHER", "The five-day forecast is not available yet. Please retry shortly.", 502);
  const forecast: ForecastDay[] = value.daily.time.map((date, i) => ({
    date, minimumC: value.daily.temperature_2m_min[i], maximumC: value.daily.temperature_2m_max[i],
    weatherCode: value.daily.weather_code[i], precipitationProbability: value.daily.precipitation_probability_max[i],
    maximumWindKmh: value.daily.wind_speed_10m_max[i],
  }));
  return {
    location: { ...location, timezone: value.timezone },
    current: { observedAtLocal: value.current.time, temperatureC: value.current.temperature_2m,
      apparentTemperatureC: value.current.apparent_temperature, humidityPercent: value.current.relative_humidity_2m,
      weatherCode: value.current.weather_code, windKmh: value.current.wind_speed_10m },
    forecast, dateBounds: dateBounds(today), retrievedAt,
    attribution: { name: "Open-Meteo", url: "https://open-meteo.com/" },
  };
}

/** Internal service for Part 4's transactional CRUD; no persistence or extra public route yet. */
export async function getTemperatureRange(input: unknown, rawRange: unknown, now = new Date()) {
  // Reject syntactically invalid input before spending upstream calls.
  const parsed = rangeSchema.parse(rawRange);
  const location = await resolveLocation(input);
  let timezone = location.timezone;
  if (!timezone) {
    // Resolve coordinate time zones using provider data; never trust a browser zone.
    const result = await providerGet("forecast", {
      latitude: location.latitude, longitude: location.longitude, timezone: "auto",
      daily: "temperature_2m_min,temperature_2m_max,temperature_2m_mean", forecast_days: 1,
      temperature_unit: "celsius",
    }, temperatureSchema, 300);
    timezone = result.value.timezone;
  }
  const today = localToday(timezone, now);
  const range = validateRange(parsed, today);
  if (!range.valid) throw new AppError("INVALID_DATE_RANGE", range.message, 400);
  const daily: TemperatureDay[] = [];
  const retrievals: string[] = [];
  for (const segment of splitRange(range.startDate, range.endDate, today)) {
    const { value, retrievedAt }: { value: z.infer<typeof temperatureSchema>; retrievedAt: string } = await providerGet(segment.archive ? "archive" : "forecast", {
      latitude: location.latitude, longitude: location.longitude, timezone,
      start_date: segment.startDate, end_date: segment.endDate,
      daily: "temperature_2m_min,temperature_2m_max,temperature_2m_mean", temperature_unit: "celsius",
      ...(segment.archive ? { models: "era5" } : {}),
    }, temperatureSchema, 300);
    const expected = datesBetween(segment.startDate, segment.endDate);
    if (value.timezone !== timezone || value.daily.time.join() !== expected.join()) incomplete();
    retrievals.push(retrievedAt);
    value.daily.time.forEach((date, i) => {
      const minimumC = value.daily.temperature_2m_min[i];
      const maximumC = value.daily.temperature_2m_max[i];
      const meanC = value.daily.temperature_2m_mean[i];
      if (minimumC === null || maximumC === null || meanC === null || minimumC > meanC || meanC > maximumC) incomplete();
      daily.push({ date, minimumC, maximumC, meanC,
        source: segment.archive ? "historical" : date < today ? "recent-model" : "forecast" });
    });
  }
  return { location: { ...location, timezone }, startDate: range.startDate, endDate: range.endDate,
    daily, retrievedAt: retrievals.sort()[0], attribution: { name: "Open-Meteo", url: "https://open-meteo.com/" } };
}

function incomplete(): never {
  throw new AppError("INCOMPLETE_WEATHER", "Temperature data is unavailable for part of this range. Choose different dates or retry later.", 502);
}
