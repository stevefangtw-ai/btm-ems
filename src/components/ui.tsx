import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
  pad = true,
}: {
  children: ReactNode;
  className?: string;
  pad?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border border-ink-700/70 bg-ink-900/70 shadow-[0_1px_0_0_rgba(255,255,255,0.03)_inset] ${pad ? "p-5" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

export function CardTitle({
  title,
  sub,
  right,
}: {
  title: string;
  sub?: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div>
        <h3 className="text-sm font-semibold tracking-wide text-slate-100">
          {title}
        </h3>
        {sub && (
          <p className="mt-1 text-xs leading-relaxed text-ink-400">{sub}</p>
        )}
      </div>
      {right}
    </div>
  );
}

export function Stat({
  label,
  value,
  sub,
  tone = "default",
  hint,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: "default" | "good" | "warn" | "bad" | "accent";
  hint?: string;
}) {
  const toneCls = {
    default: "text-slate-100",
    good: "text-volt-500",
    warn: "text-amber-peak",
    bad: "text-rose-peak",
    accent: "text-sky-mid",
  }[tone];
  return (
    <div className="rounded-xl border border-ink-700/70 bg-ink-900/70 p-4">
      <div className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-ink-400">
        {label}
        {hint && (
          <span title={hint} className="cursor-help text-ink-600">
            ⓘ
          </span>
        )}
      </div>
      <div
        className={`mt-1.5 font-mono text-2xl font-semibold tracking-tight ${toneCls}`}
      >
        {value}
      </div>
      {sub && (
        <div className="mt-1 text-[11px] leading-relaxed text-ink-400">
          {sub}
        </div>
      )}
    </div>
  );
}

export function Badge({
  children,
  tone = "slate",
}: {
  children: ReactNode;
  tone?: "slate" | "good" | "warn" | "bad" | "accent" | "violet";
}) {
  const cls = {
    slate: "border-ink-600 bg-ink-800 text-ink-300",
    good: "border-volt-500/40 bg-volt-500/10 text-volt-400",
    warn: "border-amber-peak/40 bg-amber-peak/10 text-amber-peak",
    bad: "border-rose-peak/40 bg-rose-peak/10 text-rose-peak",
    accent: "border-sky-mid/40 bg-sky-mid/10 text-sky-mid",
    violet: "border-violet-off/40 bg-violet-off/10 text-violet-off",
  }[tone];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${cls}`}
    >
      {children}
    </span>
  );
}

export function PageHeader({
  eyebrow,
  title,
  desc,
  right,
}: {
  eyebrow: string;
  title: string;
  desc: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-ink-700/60 pb-5">
      <div className="max-w-3xl">
        <div className="text-[11px] font-semibold tracking-[0.18em] text-volt-500 uppercase">
          {eyebrow}
        </div>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-white">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-400">{desc}</p>
      </div>
      {right}
    </div>
  );
}

export function Table({
  head,
  children,
}: {
  head: (string | ReactNode)[];
  children: ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-ink-700">
            {head.map((h, i) => (
              <th
                key={i}
                className={`px-3 py-2.5 text-[11px] font-medium tracking-wide text-ink-400 ${i === 0 ? "text-left" : "text-right"}`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Td({
  children,
  align = "right",
  className = "",
  mono = true,
}: {
  children?: ReactNode;
  align?: "left" | "right";
  className?: string;
  mono?: boolean;
}) {
  return (
    <td
      className={`px-3 py-2.5 ${align === "left" ? "text-left" : "text-right"} ${mono ? "font-mono" : ""} ${className}`}
    >
      {children}
    </td>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  display,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  display: string;
}) {
  return (
    <label className="block">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-xs font-medium text-ink-300">{label}</span>
        <span className="font-mono text-xs font-semibold text-volt-500">
          {display}
        </span>
      </div>
      <input
        type="range"
        className="w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function MoneyCallout({
  label,
  amount,
  note,
  tone = "good",
}: {
  label: string;
  amount: string;
  note?: string;
  tone?: "good" | "accent" | "warn" | "bad";
}) {
  const ring = {
    good: "border-volt-500/30 bg-volt-500/[0.06]",
    accent: "border-sky-mid/30 bg-sky-mid/[0.06]",
    warn: "border-amber-peak/30 bg-amber-peak/[0.06]",
    bad: "border-rose-peak/30 bg-rose-peak/[0.06]",
  }[tone];
  const text = {
    good: "text-volt-500",
    accent: "text-sky-mid",
    warn: "text-amber-peak",
    bad: "text-rose-peak",
  }[tone];
  return (
    <div className={`rounded-xl border p-5 ${ring}`}>
      <div className="text-[11px] font-medium tracking-wide text-ink-300">
        {label}
      </div>
      <div
        className={`mt-1.5 font-mono text-3xl font-semibold tracking-tight ${text}`}
      >
        {amount}
      </div>
      {note && (
        <div className="mt-2 text-xs leading-relaxed text-ink-400">{note}</div>
      )}
    </div>
  );
}

export function Bar({
  value,
  max,
  tone = "volt",
}: {
  value: number;
  max: number;
  tone?: string;
}) {
  const colors: Record<string, string> = {
    volt: "bg-volt-500",
    amber: "bg-amber-peak",
    rose: "bg-rose-peak",
    sky: "bg-sky-mid",
    violet: "bg-violet-off",
  };
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-800">
      <div
        className={`h-full rounded-full ${colors[tone] ?? colors.volt}`}
        style={{ width: `${Math.max(0, Math.min(100, (value / max) * 100))}%` }}
      />
    </div>
  );
}
