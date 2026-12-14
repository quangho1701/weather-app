import { brief } from "./brief";
import { it, expect } from "vitest";
const d = {
  date: "2026-12-14",
  minimumC: 10,
  maximumC: 29,
  maximumWindKmh: 29,
  precipitationProbability: 49,
  weatherCode: 0,
};
it("evaluates thresholds before unit conversion and avoids repeating each tip", () => {
  expect(brief([d], true)).toEqual([]);
  const edge = {
    ...d,
    minimumC: 9,
    maximumC: 30,
    maximumWindKmh: 30,
    precipitationProbability: 50,
  };
  const tips = brief([edge, edge], false);
  expect(tips).toHaveLength(4);
  expect(tips.join()).toContain("86°F");
  expect(tips.join()).toContain("19 mph");
});
