import { describe, expect, it } from "vitest";
import { countExcursions, alertsPerWeek } from "./alerts";

describe("countExcursions", () => {
  it("merges consecutive over-limit intervals into a single event", () => {
    // one continuous 3-interval excursion, not 3 separate breaches
    expect(countExcursions([100, 150, 150, 150, 100], 150)).toBe(1);
  });

  it("counts separate excursions separated by intervals below the limit", () => {
    expect(countExcursions([200, 100, 200, 200, 100, 200], 150)).toBe(3);
  });

  it("returns 0 when no interval reaches the limit", () => {
    expect(countExcursions([10, 20, 30], 150)).toBe(0);
  });

  it("returns 1 when every interval is over the limit", () => {
    expect(countExcursions([200, 200, 200], 150)).toBe(1);
  });

  it("treats a value exactly at the limit as an excursion", () => {
    expect(countExcursions([150], 150)).toBe(1);
  });
});

describe("alertsPerWeek", () => {
  it("scales the excursion count by the series' time span", () => {
    // 672 15-minute intervals = exactly one week
    const oneWeek = new Array(672).fill(100);
    oneWeek[10] = 200;
    oneWeek[11] = 200;
    oneWeek[300] = 200;
    // two distinct excursions inside a one-week series -> 2/week
    expect(alertsPerWeek(oneWeek, 15, 150)).toBeCloseTo(2, 5);
  });

  it("halves the rate when the series covers two weeks for the same event count", () => {
    const twoWeeks = new Array(672 * 2).fill(100);
    twoWeeks[10] = 200;
    twoWeeks[300] = 200;
    expect(alertsPerWeek(twoWeeks, 15, 150)).toBeCloseTo(1, 5);
  });
});
