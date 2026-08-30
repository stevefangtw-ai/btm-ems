const nf = new Intl.NumberFormat("zh-TW");

export const n = (v: number, digits = 0) =>
  new Intl.NumberFormat("zh-TW", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(v);

/** NT$ with thousands separators, no decimals. */
export const nt = (v: number) => `NT$${nf.format(Math.round(v))}`;

/** NT$ compacted to 萬 / 億 for headline tiles. */
export function ntShort(v: number) {
  const a = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  if (a >= 1e8) return `${sign}NT$${(a / 1e8).toFixed(2)} 億`;
  if (a >= 1e4) return `${sign}NT$${(a / 1e4).toFixed(a >= 1e6 ? 0 : 1)} 萬`;
  return `${sign}NT$${nf.format(Math.round(a))}`;
}

export const kwh = (v: number) => {
  if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(2)} GWh`;
  if (Math.abs(v) >= 1e3) return `${nf.format(Math.round(v / 1e3))} MWh`;
  return `${nf.format(Math.round(v))} kWh`;
};

export const pct = (v: number, digits = 1) => `${v.toFixed(digits)}%`;

export const kw = (v: number) => `${nf.format(Math.round(v))} kW`;

export function monthLabel(m: string) {
  const [y, mo] = m.split("-");
  return `${y.slice(2)}/${mo}`;
}

export function shortTime(iso: string) {
  return iso.replace("T", " ").slice(5, 16);
}
