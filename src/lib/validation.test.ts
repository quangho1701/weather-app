import { describe, expect, it } from "vitest";
import { dateSchema, locationInputSchema, parseCoordinates, parseLocationQuery, searchQuerySchema } from "./validation";

describe("input validation", () => {
  it.each(["", " ", "a", "x".repeat(121)])("rejects unusable searches: %s", (q) => expect(searchQuerySchema.safeParse(q).success).toBe(false));
  it("preserves postal codes with leading zeroes", () => expect(searchQuerySchema.parse(" 02108 ")).toBe("02108"));
  it("parses signed coordinates and zero without geocoding", () => {
    expect(parseCoordinates(" -0, +180 ")).toEqual({ kind: "coordinates", latitude: -0, longitude: 180 });
    expect(parseCoordinates("Paris, France")).toBeNull();
  });
  it.each(["91,0", "0,181", "1,", "1,2,3", "1,NaN", "1,Infinity", "1,0x10"])("rejects invalid coordinate pairs: %s", (q) => expect(() => parseCoordinates(q)).toThrow());
  it.each(["2026-02-29", "2024-02-30", "2026-13-01", "2026-1-01", "no-date"])("rejects invalid dates: %s", (value) => expect(dateSchema.safeParse(value).success).toBe(false));
  it("accepts real leap days", () => expect(dateSchema.parse("2024-02-29")).toBe("2024-02-29"));
  it("rejects extra trusted-looking location metadata", () => expect(locationInputSchema.safeParse({ kind: "coordinates", latitude: 0, longitude: 0, timezone: "UTC" }).success).toBe(false));
  it.each([
    "kind=coordinates&latitude=&longitude=0", "kind=coordinates&latitude=0x10&longitude=0",
    "kind=coordinates&latitude=0&latitude=1&longitude=0", "kind=coordinates&latitude=Infinity&longitude=0",
    "kind=place&query=Paris&id=0", "kind=place&query=Paris&id=1&timezone=UTC",
  ])("rejects malformed query: %s", (query) => expect(() => parseLocationQuery(new URLSearchParams(query))).toThrow());
});
