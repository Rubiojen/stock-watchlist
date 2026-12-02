import { describe, expect, it } from "@jest/globals";

import { formatClock, formatPercent, formatPrice } from "./format";

describe("format", () => {
  it("formats a price in US dollars", () => {
    expect(formatPrice(351.19)).toBe("$351.19");
    expect(formatPrice(1234.5)).toBe("$1,234.50");
  });

  it.each([
    [1.5, "+1.50%"],
    [-0.7938, "−0.79%"],
    [0, "0.00%"],
    [-0.001, "0.00%"],
  ])("formats %d percent as %s", (value, expected) => {
    expect(formatPercent(value)).toBe(expected);
  });

  it("formats a time as a 24-hour clock", () => {
    expect(formatClock(new Date(2026, 11, 2, 9, 5, 7).getTime())).toBe(
      "09:05:07",
    );
  });
});
