import type { ReactNode } from "react";
import { nt, ntShort } from "../lib/format";

export const chartAxis = {
  stroke: "#475569",
  tick: { fill: "#94a3b8", fontSize: 10, fontFamily: "var(--font-mono)" },
  tickLine: false,
  axisLine: { stroke: "#1e293b" },
} as const;

export const chartTooltip = {
  contentStyle: {
    background: "#0f172a",
    border: "1px solid #334155",
    borderRadius: 8,
    fontSize: 11,
    fontFamily: "var(--font-mono)",
    padding: "8px 10px",
  },
  labelStyle: { color: "#e2e8f0", marginBottom: 4, fontWeight: 600 },
  itemStyle: { padding: "1px 0" },
  cursor: { stroke: "#334155", strokeWidth: 1 },
} as const;

/** Recharts hands formatters a widened value type — normalize it before doing math. */
type RVal = number | string | readonly (number | string)[] | undefined;
type RName = number | string | undefined;

export const num = (v: RVal): number => Number(Array.isArray(v) ? v[0] : v);

/** Tooltip formatter that renders the value as NT$ and keeps the series name. */
export const moneyFmt = (v: RVal, name: RName): [string, string] => [
  nt(num(v)),
  String(name ?? ""),
];

/** Tooltip formatter with a fixed series label. */
export const moneyFmtAs =
  (label: string) =>
  (v: RVal): [string, string] => [nt(num(v)), label];

/** Percent formatter with 3 decimals, used by the forecast accuracy charts. */
export const pctFmt = (v: RVal, name: RName): [string, string] => [
  `${num(v).toFixed(3)}%`,
  String(name ?? ""),
];

/** LabelList formatter — receives a ReactNode, must return a ReactNode. */
export const labelMoney = (v: ReactNode): string => nt(num(v as RVal));

export const labelShort = (v: ReactNode): string => {
  const x = num(v as RVal);
  return x > 0 ? ntShort(x) : "基準";
};

export const labelShortSigned = (v: ReactNode): string => {
  const x = num(v as RVal);
  return x < 0 ? `−${ntShort(-x)}` : ntShort(x);
};
