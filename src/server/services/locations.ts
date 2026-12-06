import "server-only";
import { locationInputSchema, parseCoordinates, searchQuerySchema } from "@/lib/validation";
import type { LocationChoice } from "@/lib/weather-types";
import { AppError } from "../errors";
import { providerGet } from "../providers/client";
import { geocodingSchema } from "../providers/schemas";

export async function searchLocations(rawQuery: unknown): Promise<LocationChoice[]> {
  const query = searchQuerySchema.parse(rawQuery);
  const coordinates = parseCoordinates(query);
  if (coordinates?.kind === "coordinates") return [{ input: coordinates,
    name: `${coordinates.latitude}, ${coordinates.longitude}`, latitude: coordinates.latitude, longitude: coordinates.longitude, timezone: null }];
  const { value } = await providerGet("geocoding", { name: query, count: 10, language: "en", format: "json" }, geocodingSchema, 86400);
  return (value.results ?? []).map((place) => ({
    input: { kind: "place", query, id: place.id },
    name: [...new Set([place.name, place.admin1, place.country].filter(Boolean))].join(", "),
    latitude: place.latitude, longitude: place.longitude, timezone: place.timezone,
  }));
}

export async function resolveLocation(rawInput: unknown): Promise<LocationChoice> {
  const input = locationInputSchema.parse(rawInput);
  if (input.kind === "coordinates") return { input, name: `${input.latitude}, ${input.longitude}`, latitude: input.latitude, longitude: input.longitude, timezone: null };
  const choices = await searchLocations(input.query);
  const selected = choices.find((choice) => choice.input.kind === "place" && choice.input.id === input.id);
  if (!selected) throw new AppError("LOCATION_NOT_FOUND", "That location is no longer in the search results. Search and select it again.", 404);
  return selected;
}
