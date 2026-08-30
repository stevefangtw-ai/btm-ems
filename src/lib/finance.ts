import { A } from "./data";
import type { BessRow } from "./types";

export interface FinanceInputs {
  capexPerKwh: number;
  capexPerKw: number;
  subsidyPct: number;
  discountRate: number;
  omPct: number;
  degradation: number;
  escalation: number;
  lifeYears: number;
  augmentationYear: number;
  augmentationPct: number;
}

export const DEFAULT_INPUTS: FinanceInputs = {
  capexPerKwh: A.assumptions.capexPerKwh,
  capexPerKw: A.assumptions.capexPerKw,
  subsidyPct: 0,
  discountRate: A.assumptions.discountRate,
  omPct: A.assumptions.omPctOfCapex,
  degradation: A.assumptions.degradationPerYear,
  escalation: A.assumptions.tariffEscalation,
  lifeYears: A.assumptions.lifeYears,
  augmentationYear: A.assumptions.augmentationYear,
  augmentationPct: A.assumptions.augmentationPctOfCapex,
};

export interface YearRow {
  year: number;
  saving: number;
  om: number;
  augmentation: number;
  net: number;
  cumulative: number;
  discounted: number;
}

export interface FinanceResult {
  grossCapex: number;
  netCapex: number;
  rows: YearRow[];
  irr: number | null;
  npv: number;
  paybackYears: number | null;
  lifetimeNet: number;
  lcos: number;
}

export function computeFinance(
  sys: BessRow,
  annualSaving: number,
  i: FinanceInputs,
): FinanceResult {
  const grossCapex = sys.energyKwh * i.capexPerKwh + sys.powerKw * i.capexPerKw;
  const netCapex = grossCapex * (1 - i.subsidyPct);
  const cf: number[] = [-netCapex];
  const rows: YearRow[] = [];
  let cumulative = -netCapex;
  let payback: number | null = null;
  let totalDischarge = 0;
  let totalCost = netCapex;

  for (let y = 1; y <= i.lifeYears; y++) {
    const cap = Math.pow(1 - i.degradation, y - 1);
    const esc = Math.pow(1 + i.escalation, y - 1);
    const saving = annualSaving * cap * esc;
    const om = -grossCapex * i.omPct * esc;
    const aug = y === i.augmentationYear ? -grossCapex * i.augmentationPct : 0;
    const net = saving + om + aug;
    const prev = cumulative;
    cumulative += net;
    if (payback === null && cumulative >= 0 && net > 0) {
      payback = y - 1 + -prev / net;
    }
    cf.push(net);
    rows.push({
      year: y,
      saving,
      om,
      augmentation: aug,
      net,
      cumulative,
      discounted: net / Math.pow(1 + i.discountRate, y),
    });
    totalDischarge += sys.dischargedMwh * 1000 * cap;
    totalCost += -om - aug;
  }

  return {
    grossCapex,
    netCapex,
    rows,
    irr: irr(cf),
    npv: cf.reduce((a, c, k) => a + c / Math.pow(1 + i.discountRate, k), 0),
    paybackYears: payback,
    lifetimeNet: cumulative,
    lcos: totalDischarge > 0 ? totalCost / totalDischarge : 0,
  };
}

export function irr(cf: number[]): number | null {
  const npv = (r: number) =>
    cf.reduce((a, c, k) => a + c / Math.pow(1 + r, k), 0);
  let lo = -0.9;
  let hi = 3;
  if (npv(lo) * npv(hi) > 0) return null;
  for (let k = 0; k < 200; k++) {
    const m = (lo + hi) / 2;
    if (npv(lo) * npv(m) <= 0) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}
