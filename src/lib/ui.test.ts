import { expect, it } from "vitest";
import { temp, wind } from "./ui";
it("converts metric values and keeps missing measurements distinct from zero", () => {
  expect(temp(0, false)).toBe("32°F");
  expect(temp(null, true)).toBe("—");
  expect(wind(16.09344, false)).toBe("10 mph");
});
