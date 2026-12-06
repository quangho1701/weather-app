import { z } from "zod";
import { dateSchema } from "@/lib/validation";

export const timezoneSchema = z.string().refine((timezone) => {
  try { new Intl.DateTimeFormat("en", { timeZone: timezone }).format(); return true; } catch { return false; }
});
const nullableNumber = z.number().finite().nullable();
export const geocodingSchema = z.object({
  error: z.never().optional(),
  results: z.array(z.object({
    id: z.number().int().positive(), name: z.string().min(1),
    latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180),
    timezone: timezoneSchema, admin1: z.string().optional(), country: z.string().optional(),
  })).max(10).optional(),
});
const temperatureFields = {
  time: z.array(dateSchema).min(1).max(31),
  temperature_2m_min: z.array(nullableNumber), temperature_2m_max: z.array(nullableNumber),
};
export const dashboardSchema = z.object({
  timezone: timezoneSchema,
  current: z.object({
    time: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
    temperature_2m: nullableNumber, apparent_temperature: nullableNumber,
    relative_humidity_2m: z.number().min(0).max(100).nullable(),
    weather_code: z.number().int().nonnegative().nullable(), wind_speed_10m: z.number().nonnegative().nullable(),
  }),
  daily: z.object({
    ...temperatureFields,
    weather_code: z.array(z.number().int().nonnegative().nullable()),
    precipitation_probability_max: z.array(z.number().min(0).max(100).nullable()),
    wind_speed_10m_max: z.array(z.number().nonnegative().nullable()),
  }).refine((v) => Object.values(v).every((array) => array.length === v.time.length)),
});
export const temperatureSchema = z.object({
  timezone: timezoneSchema,
  daily: z.object({ ...temperatureFields, temperature_2m_mean: z.array(nullableNumber) })
    .refine((v) => Object.values(v).every((array) => array.length === v.time.length)),
});
