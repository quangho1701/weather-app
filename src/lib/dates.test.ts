import { describe, expect, it } from "vitest";
import { addDays, datesBetween, localToday, splitRange, validateRange } from "./dates";

describe("destination calendar dates", () => {
  it("uses destination day instead of browser/server day", () => {
    const now = new Date("2026-12-06T02:00:00Z");
    expect(localToday("America/Los_Angeles", now)).toBe("2026-12-05");
    expect(localToday("Asia/Tokyo", now)).toBe("2026-12-06");
  });
  it("handles DST and leap boundaries without 23/25-hour date shifts", () => {
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(datesBetween("2026-03-07", "2026-03-09")).toHaveLength(3);
    expect(localToday("America/New_York", new Date("2026-03-08T07:01:00Z"))).toBe("2026-03-08");
    expect(localToday("America/New_York", new Date("2026-11-01T06:01:00Z"))).toBe("2026-11-01");
  });
  it("accepts single days, 31 days, earliest date, and last supported forecast date", () => {
    for (const [startDate, endDate] of [["1940-01-01", "1940-01-01"], ["2026-01-01", "2026-01-31"], ["2026-12-12", "2026-12-12"]]) {
      expect(validateRange({ startDate, endDate }, "2026-12-06").valid).toBe(true);
    }
  });
  it.each([["1939-12-31", "1940-01-01"], ["2026-01-01", "2026-02-01"], ["2026-12-06", "2026-12-13"]])("rejects unsupported range %s to %s", (startDate, endDate) => {
    expect(validateRange({ startDate, endDate }, "2026-12-06").valid).toBe(false);
  });
  it("rejects reversed ranges", () => expect(() => validateRange({ startDate: "2026-01-02", endDate: "2026-01-01" }, "2026-12-06")).toThrow());
  it("splits exactly at the archive boundary without gaps or overlap", () => {
    expect(splitRange("2026-11-28", "2026-12-07", "2026-12-06")).toEqual([
      { startDate: "2026-11-28", endDate: "2026-11-29", archive: true },
      { startDate: "2026-11-30", endDate: "2026-12-07", archive: false },
    ]);
    expect(splitRange("2026-11-29", "2026-11-29", "2026-12-06")).toHaveLength(1);
    expect(splitRange("2026-12-06", "2026-12-07", "2026-12-06")[0].archive).toBe(false);
  });
});
