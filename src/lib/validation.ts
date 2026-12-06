import { z } from "zod";

export const searchQuerySchema = z.string().trim().min(2, "Enter at least two characters.").max(120);
export const coordinatesSchema = z.object({
  kind: z.literal("coordinates"),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
}).strict();
export const locationInputSchema = z.discriminatedUnion("kind", [
  coordinatesSchema,
  z.object({ kind: z.literal("place"), query: searchQuerySchema, id: z.number().int().positive() }).strict(),
]);
export type LocationInput = z.infer<typeof locationInputSchema>;

export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD.").refine((value) => {
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, "Enter a real calendar date.");
export const rangeSchema = z.object({ startDate: dateSchema, endDate: dateSchema }).strict()
  .refine((v) => v.startDate <= v.endDate, { path: ["endDate"], message: "End date must be on or after start date." });

/** Decimal coordinates only; numeric-looking malformed pairs must not become place searches. */
export function parseCoordinates(query: string): LocationInput | null {
  if (!/^\s*[+\-\d.]/.test(query) || !query.includes(",")) return null;
  const parts = query.split(",").map((part) => part.trim());
  const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
  if (parts.length !== 2 || !parts.every((part) => decimal.test(part))) {
    throw new z.ZodError([{ code: "custom", path: ["q"], message: "Enter coordinates as latitude, longitude." }]);
  }
  return coordinatesSchema.parse({ kind: "coordinates", latitude: Number(parts[0]), longitude: Number(parts[1]) });
}

export function queryObject(params: URLSearchParams) {
  const output: Record<string, string> = {};
  for (const [key, value] of params) {
    if (key in output) throw new z.ZodError([{ code: "custom", path: [key], message: "Specify this parameter once." }]);
    output[key] = value;
  }
  return output;
}

export function parseLocationQuery(params: URLSearchParams): LocationInput {
  const raw = queryObject(params);
  // Do not coerce empty strings, whitespace, hex, or Infinity into coordinates.
  const numeric = z.string().regex(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/).transform(Number);
  if (raw.kind === "coordinates") {
    return coordinatesSchema.parse({ ...raw, latitude: numeric.parse(raw.latitude), longitude: numeric.parse(raw.longitude) });
  }
  return locationInputSchema.parse({ ...raw, id: z.string().regex(/^\d+$/).transform(Number).parse(raw.id) });
}
