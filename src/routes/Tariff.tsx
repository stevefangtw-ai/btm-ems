import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { A, PERIOD_COLOR, PERIOD_LABEL, loadRates } from "../lib/data";
import { kwh, monthLabel, n, nt, ntShort, pct } from "../lib/format";
import {
  Badge,
  Card,
  CardTitle,
  PageHeader,
  Stat,
  Table,
  Td,
} from "../components/ui";
import { chartAxis, chartTooltip, moneyFmt } from "../components/chart";

const TOU_GRID = [
  {
    season: "夏月（5/16 – 10/15）",
    rows: [
      {
        day: "週一 ~ 週五",
        blocks: [
          { from: 0, to: 9, p: "off" },
          { from: 9, to: 16, p: "mid" },
          { from: 16, to: 22, p: "peak" },
          { from: 22, to: 24, p: "mid" },
        ],
      },
      {
        day: "週六",
        blocks: [
          { from: 0, to: 9, p: "off" },
          { from: 9, to: 24, p: "sat" },
        ],
      },
      { day: "週日・離峰日", blocks: [{ from: 0, to: 24, p: "off" }] },
    ],
  },
  {
    season: "非夏月（10/16 – 5/15）",
    rows: [
      {
        day: "週一 ~ 週五",
        blocks: [
          { from: 0, to: 6, p: "off" },
          { from: 6, to: 11, p: "mid" },
          { from: 11, to: 14, p: "off" },
          { from: 14, to: 24, p: "mid" },
        ],
      },
      {
        day: "週六",
        blocks: [
          { from: 0, to: 6, p: "off" },
          { from: 6, to: 24, p: "sat" },
        ],
      },
      { day: "週日・離峰日", blocks: [{ from: 0, to: 24, p: "off" }] },
    ],
  },
] as const;

export default function Tariff() {
  const rates = loadRates();
  const totalKwh = A.meta.annualKwh;
  const periodRows = (["peak", "mid", "sat", "off"] as const).map((k) => {
    const kWh = A.baseline.kwhByPeriod[k];
    const rate = k === "peak" ? A.rates.energy.S.peak : A.rates.energy.S[k];
    return { k, kWh, rate, cost: kWh * rate };
  });
  const energyTotal = periodRows.reduce((a, b) => a + b.cost, 0);

  const monthly = A.baseline.months.map((m) => ({
    month: monthLabel(m.month),
    基本電費: m.basic,
    流動電費: m.energy,
    season: m.season,
    total: m.basic + m.energy,
  }));

  return (
    <>
      <PageHeader
        eyebrow="M2 · Tariff Engine"
        title="TOU 帳單還原引擎"
        desc={`內建台電高壓三段式時間電價（${A.meta.rateVersion}），逐 15 分鐘判定季別與時段、套用對應費率，把 ${n(A.meta.intervals)} 筆原始數據還原成一張可驗證的年度電費結構。這是後續所有效益試算的計價核心。`}
        right={<Badge tone="accent">費率版本可切換</Badge>}
      />

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="年度總電費"
          value={ntShort(A.baseline.total)}
          sub={`平均 ${(A.baseline.total / totalKwh).toFixed(2)} 元／度`}
        />
        <Stat
          label="基本電費"
          value={ntShort(A.baseline.basic)}
          sub={`佔 ${pct((A.baseline.basic / A.baseline.total) * 100)}`}
          tone="warn"
        />
        <Stat
          label="流動電費"
          value={ntShort(A.baseline.energy)}
          sub={`佔 ${pct((A.baseline.energy / A.baseline.total) * 100)}`}
          tone="accent"
        />
        <Stat
          label="夏月尖峰／離峰價差"
          value={`${(A.rates.energy.S.peak - A.rates.energy.S.off).toFixed(2)} 元`}
          sub={`每度　${A.rates.energy.S.peak} → ${A.rates.energy.S.off}`}
          tone="good"
          hint="這個價差就是 BESS load shifting 的獲利來源。"
        />
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-[1fr_420px]">
        <Card>
          <CardTitle
            title="時段定義圖（24 小時）"
            sub="台電高壓三段式時間電價的時段劃分。非夏月的 11:00–14:00 是第二個離峰充電視窗。"
          />
          {TOU_GRID.map((g) => (
            <div key={g.season} className="mb-5 last:mb-0">
              <div className="mb-2.5 text-xs font-semibold text-slate-200">
                {g.season}
              </div>
              {g.rows.map((r) => (
                <div key={r.day} className="mb-2 flex items-center gap-3">
                  <div className="w-24 shrink-0 text-[11px] text-ink-400">
                    {r.day}
                  </div>
                  <div className="flex h-6 flex-1 overflow-hidden rounded-md">
                    {r.blocks.map((b, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-center text-[9px] font-medium text-ink-950"
                        style={{
                          width: `${((b.to - b.from) / 24) * 100}%`,
                          backgroundColor:
                            PERIOD_COLOR[b.p as keyof typeof PERIOD_COLOR],
                        }}
                        title={`${b.from}:00–${b.to}:00 ${PERIOD_LABEL[b.p as keyof typeof PERIOD_LABEL]}`}
                      >
                        {b.to - b.from >= 4
                          ? PERIOD_LABEL[b.p as keyof typeof PERIOD_LABEL]
                          : ""}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ))}
          <div className="mt-1 flex items-center justify-between border-t border-ink-700 pt-3">
            <div className="flex gap-3">
              {(["off", "sat", "mid", "peak"] as const).map((k) => (
                <span
                  key={k}
                  className="flex items-center gap-1.5 text-[10px] text-ink-400"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: PERIOD_COLOR[k] }}
                  />
                  {PERIOD_LABEL[k]}
                </span>
              ))}
            </div>
            <span className="font-mono text-[10px] text-ink-600">
              0:00 ────────── 24:00
            </span>
          </div>
        </Card>

        <Card>
          <CardTitle title="流動電費費率表" sub="元／度" />
          <Table head={["時段", "夏月", "非夏月"]}>
            {rates.map((r) => (
              <tr
                key={r.key}
                className="border-b border-ink-800/70 last:border-0"
              >
                <Td align="left">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: PERIOD_COLOR[r.key] }}
                    />
                    <span className="text-slate-100">
                      {PERIOD_LABEL[r.key]}
                    </span>
                  </div>
                  <div className="mt-0.5 ml-4.5 text-[10px] leading-tight text-ink-600">
                    {r.window}
                  </div>
                </Td>
                <Td
                  className={
                    r.key === "peak"
                      ? "text-base font-semibold text-rose-peak"
                      : "text-slate-100"
                  }
                >
                  {r.summer.toFixed(2)}
                </Td>
                <Td className="text-slate-100">
                  {r.winter === null ? "—" : r.winter.toFixed(2)}
                </Td>
              </tr>
            ))}
          </Table>
          <div className="mt-4 border-t border-ink-700 pt-3">
            <div className="mb-2 text-[11px] font-semibold text-slate-200">
              基本電費（經常契約）
            </div>
            <Table head={["", "夏月", "非夏月"]}>
              <tr>
                <Td align="left" mono={false} className="text-slate-100">
                  元／瓩／月
                </Td>
                <Td>{A.rates.basic.regular.S.toFixed(2)}</Td>
                <Td>{A.rates.basic.regular.N.toFixed(2)}</Td>
              </tr>
            </Table>
          </div>
        </Card>
      </div>

      <Card className="mb-6">
        <CardTitle
          title="分時段用電量與電費：度數多的不一定貴"
          sub="離峰用電佔 45% 卻只花 27% 的流動電費；尖峰只有 7.8% 的度數，卻吃掉 16.2%。"
        />
        <Table
          head={[
            "時段",
            "年用電量",
            "佔用電量",
            "適用單價",
            "年流動電費",
            "佔電費",
            "每度成本影響",
          ]}
        >
          {periodRows.map((r) => (
            <tr key={r.k} className="border-b border-ink-800/70 last:border-0">
              <Td align="left">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: PERIOD_COLOR[r.k] }}
                  />
                  <span className="text-slate-100">{PERIOD_LABEL[r.k]}</span>
                </div>
              </Td>
              <Td>{kwh(r.kWh)}</Td>
              <Td>
                <div className="flex items-center justify-end gap-2">
                  <div className="h-1 w-16 overflow-hidden rounded-full bg-ink-800">
                    <div
                      className="h-full opacity-50"
                      style={{
                        width: `${(r.kWh / totalKwh) * 100}%`,
                        backgroundColor: PERIOD_COLOR[r.k],
                      }}
                    />
                  </div>
                  <span className="w-11 text-ink-400">
                    {pct((r.kWh / totalKwh) * 100)}
                  </span>
                </div>
              </Td>
              <Td className="text-slate-100">{r.rate.toFixed(2)}</Td>
              <Td>{nt(r.cost)}</Td>
              <Td>
                <div className="flex items-center justify-end gap-2">
                  <div className="h-1 w-16 overflow-hidden rounded-full bg-ink-800">
                    <div
                      className="h-full"
                      style={{
                        width: `${(r.cost / energyTotal) * 100}%`,
                        backgroundColor: PERIOD_COLOR[r.k],
                      }}
                    />
                  </div>
                  <span className="w-11 font-semibold text-slate-100">
                    {pct((r.cost / energyTotal) * 100)}
                  </span>
                </div>
              </Td>
              <Td className="text-ink-400">
                {(r.cost / energyTotal / (r.kWh / totalKwh)).toFixed(2)}×
              </Td>
            </tr>
          ))}
          <tr className="border-t-2 border-ink-700">
            <Td align="left" className="font-semibold text-slate-100">
              合計
            </Td>
            <Td className="font-semibold">{kwh(totalKwh)}</Td>
            <Td className="text-ink-400">100%</Td>
            <Td className="text-ink-400">
              {(energyTotal / totalKwh).toFixed(2)} 均價
            </Td>
            <Td className="font-semibold text-slate-100">{nt(energyTotal)}</Td>
            <Td className="text-ink-400">100%</Td>
            <Td className="text-ink-400">—</Td>
          </tr>
        </Table>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle
            title="逐月電費還原（基本 vs 流動）"
            sub="夏月費率較高，8–9 月與 5–7 月是電費高原。"
          />
          <ResponsiveContainer width="100%" height={280}>
            <BarChart
              data={monthly}
              margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid stroke="#1e293b" vertical={false} />
              <XAxis dataKey="month" {...chartAxis} />
              <YAxis
                {...chartAxis}
                width={64}
                tickFormatter={(v) => `${(Number(v) / 1e6).toFixed(0)}M`}
              />
              <Tooltip {...chartTooltip} formatter={moneyFmt} />
              <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
              <Bar
                isAnimationActive={false}
                dataKey="流動電費"
                stackId="a"
                fill="#1e40af"
              >
                {monthly.map((m, i) => (
                  <Cell
                    key={i}
                    fill={m.season === "S" ? "#0ea5e9" : "#334155"}
                  />
                ))}
              </Bar>
              <Bar
                isAnimationActive={false}
                dataKey="基本電費"
                stackId="a"
                fill="#f59e0b"
                radius={[3, 3, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
          <p className="mt-2 text-[11px] text-ink-400">
            流動電費依季別著色（亮＝夏月）。基本電費（橘）每月固定，與用電量完全無關
            — 這就是為什麼契約容量最佳化是「純利」。
          </p>
        </Card>

        <Card>
          <CardTitle
            title="逐月帳單明細"
            sub="可與台電實際帳單逐月對帳，誤差須 < 1%。"
          />
          <div className="max-h-[320px] overflow-y-auto">
            <Table
              head={[
                "月份",
                "季別",
                "最高需量",
                "基本電費",
                "流動電費",
                "月合計",
              ]}
            >
              {A.baseline.months.map((m) => (
                <tr
                  key={m.month}
                  className="border-b border-ink-800/70 last:border-0"
                >
                  <Td align="left" className="text-slate-100">
                    {m.month}
                  </Td>
                  <Td>
                    <Badge tone={m.season === "S" ? "warn" : "slate"}>
                      {m.season === "S" ? "夏月" : "非夏月"}
                    </Badge>
                  </Td>
                  <Td>{n(m.maxKw)} kW</Td>
                  <Td>{nt(m.basic)}</Td>
                  <Td>{nt(m.energy)}</Td>
                  <Td className="font-semibold text-slate-100">
                    {nt(m.basic + m.energy)}
                  </Td>
                </tr>
              ))}
            </Table>
          </div>
        </Card>
      </div>
    </>
  );
}
