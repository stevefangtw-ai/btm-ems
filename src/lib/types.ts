export type PeriodKey = "peak" | "mid" | "sat" | "off";
export type Season = "S" | "N";

export interface Meta {
  customer: string;
  meterId: string;
  tariff: string;
  rateVersion: string;
  contractKw: number;
  from: string;
  to: string;
  intervals: number;
  annualKwh: number;
  peakKw: number;
  peakAt: string;
  avgKw: number;
  loadFactor: number;
  contractUtil: number;
}

export interface Rates {
  basic: { regular: Record<Season, number> };
  energy: Record<Season, Record<PeriodKey, number>>;
}

export interface MonthBill {
  month: string;
  season: Season;
  maxKw: number;
  maxAt: string;
  basic: number;
  penalty: number;
  energy: number;
  unitPrice: number;
  kwh: Partial<Record<PeriodKey, number>>;
}

export interface Bill {
  contractKw: number;
  basic: number;
  penalty: number;
  energy: number;
  total: number;
  months: MonthBill[];
  kwhByPeriod: Record<PeriodKey, number>;
}

export interface SweepRow {
  c: number;
  basic: number;
  penalty: number;
  total: number;
  breaches: number;
  curtailKwh: number;
  maxOverKw: number;
}

export interface CurtailRow {
  c: number;
  total: number;
  breaches: number;
  curtailKwh: number;
  maxOverKw: number;
  curtailPctOfLoad: number;
}

export interface BessRow {
  powerKw: number;
  energyKwh: number;
  durationH: number;
  contractKw: number;
  annualBill: number;
  annualSaving: number;
  capex: number;
  paybackYears: number;
  irr: number | null;
  npv: number;
  chargedMwh: number;
  dischargedMwh: number;
  cyclesPerYear: number;
  peakReductionKw: number;
}

export interface DispatchRow {
  t: string;
  load: number;
  net: number;
  charge: number;
  discharge: number;
  period: PeriodKey;
  price: number;
  soc: number;
}

export interface Scenario {
  label: string;
  capexPerKwh: number;
  subsidy: number;
  capex: number;
  irr: number | null;
  payback: number;
  npv: number;
}

export interface CashflowRow {
  year: number;
  saving: number;
  om: number;
  augmentation: number;
  net: number;
}

export interface ShapePoint {
  i: number;
  t: string;
  avg: number;
  p95: number;
  p05: number;
  max: number;
}

export interface DailyRow {
  d: string;
  max: number;
  min: number;
  avg: number;
  kwh: number;
  dow: number;
  season: Season;
}

export interface Assumptions {
  capexPerKwh: number;
  capexPerKw: number;
  lifeYears: number;
  discountRate: number;
  omPctOfCapex: number;
  degradationPerYear: number;
  tariffEscalation: number;
  roundTripEff: number;
  dod: number;
  augmentationYear: number;
  augmentationPctOfCapex: number;
}

export interface Analysis {
  meta: Meta;
  rates: Rates;
  baseline: Bill;
  sweep: SweepRow[];
  optimal: SweepRow;
  safe: SweepRow;
  curtail: CurtailRow[];
  bessSweep: BessRow[];
  recommended: BessRow;
  recommendedBill: Bill;
  dispatchDay: { date: string; rows: DispatchRow[] };
  scenarios: Scenario[];
  cashflow: CashflowRow[];
  shape: Record<string, ShapePoint[]>;
  ldc: { pct: number; kw: number }[];
  topPeaks: {
    at: string;
    kw: number;
    period: PeriodKey;
    season: Season;
    overOpt: number;
  }[];
  daily: DailyRow[];
  assumptions: Assumptions;
}

export interface Series {
  start: string;
  stepMin: number;
  kw: number[];
}

export interface Forecast {
  summary: {
    acc12h: number;
    acc24h: number;
    acc48h: number;
    mape48h: number;
    rmseKw: number;
    backtestDays: number;
    target: number;
  };
  horizon: { h: number; acc: number; mape: number; p90: number }[];
  daily: { d: string; acc: number; mape: number }[];
  live: {
    t: string;
    actual: number;
    forecast: number;
    lo: number;
    hi: number;
    period: PeriodKey;
    h: number;
  }[];
  history: { t: string; actual: number }[];
  rolling: {
    issuedAt: string;
    lead: number;
    points: { t: string; f: number }[];
  }[];
  model: {
    name: string;
    features: string[];
    retrain: string;
    horizonMax: number;
  };
}
