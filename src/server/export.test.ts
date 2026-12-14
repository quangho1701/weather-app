import { expect, it } from "vitest";
import { csvCell } from "./export";
it("quotes embedded line breaks and double quotes and protects spreadsheet formulas", () => {
  expect(csvCell('a,"b"\nc')).toBe('"a,""b""\nc"');
  expect(csvCell(" =1+2")).toBe('"\' =1+2"');
  expect(csvCell(-5)).toBe("-5");
});
