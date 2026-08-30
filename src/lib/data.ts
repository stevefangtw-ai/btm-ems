import analysisJson from "../data/analysis.json";
import forecastJson from "../data/forecast.json";
import seriesJson from "../data/series.json";
import type { Analysis, Forecast, PeriodKey, Series } from "./types";

export const A = analysisJson as unknown as Analysis;
export const F = forecastJson as unknown as Forecast;
export const S = seriesJson as unknown as Series;

export const PERIOD_LABEL: Record<PeriodKey, string> = {
  peak: "尖峰",
  mid: "半尖峰",
  sat: "週六半尖峰",
  off: "離峰",
};

export const PERIOD_COLOR: Record<PeriodKey, string> = {
  peak: "#f43f5e",
  mid: "#f59e0b",
  sat: "#38bdf8",
  off: "#a78bfa",
};

export const SEASON_LABEL = { S: "夏月", N: "非夏月" } as const;

/** Annual bill under the customer's current 3,150 kW contract. */
export const BASELINE_TOTAL = A.baseline.total;

/** Zero-capex saving from right-sizing the contract alone. */
export const CONTRACT_SAVING = A.baseline.basic - A.optimal.total;

/** Conservative (zero-breach) contract saving. */
export const SAFE_SAVING = A.baseline.basic - A.safe.total;

/** Incremental annual saving attributable to the recommended BESS. */
export const BESS_SAVING = A.recommended.annualSaving;

/** Everything together, versus today. */
export const TOTAL_SAVING = BASELINE_TOTAL - A.recommended.annualBill;

export function loadRates() {
  const r = A.rates;
  return [
    {
      key: "peak" as PeriodKey,
      summer: r.energy.S.peak,
      winter: null,
      window: "夏月 週一–週五 16:00–22:00",
    },
    {
      key: "mid" as PeriodKey,
      summer: r.energy.S.mid,
      winter: r.energy.N.mid,
      window: "夏月 09–16、22–24；非夏月 06–11、14–24",
    },
    {
      key: "sat" as PeriodKey,
      summer: r.energy.S.sat,
      winter: r.energy.N.sat,
      window: "週六 夏月 09–24；非夏月 06–24",
    },
    {
      key: "off" as PeriodKey,
      summer: r.energy.S.off,
      winter: r.energy.N.off,
      window: "其餘全部時間、週日及離峰日",
    },
  ];
}
