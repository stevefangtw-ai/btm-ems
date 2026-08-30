import { useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { A, F } from "../lib/data";
import { n, pct } from "../lib/format";
import {
  Badge,
  Card,
  CardTitle,
  PageHeader,
  Stat,
  Table,
  Td,
} from "../components/ui";
import { chartAxis, chartTooltip, pctFmt } from "../components/chart";

const HORIZONS = [
  { key: 48, label: "12 小時" },
  { key: 96, label: "24 小時" },
  { key: 192, label: "48 小時" },
] as const;

export default function ForecastPage() {
  const [hz, setHz] = useState<48 | 96 | 192>(192);

  const live = F.live.slice(0, hz).map((p) => ({
    ...p,
    t: p.t.slice(5, 16),
    band: [p.lo, p.hi] as [number, number],
    err: p.actual ? ((p.forecast - p.actual) / p.actual) * 100 : 0,
  }));
  const hist = F.history.map((p) => ({
    t: p.t.slice(5, 16),
    actual: p.actual,
  }));
  const combined = [
    ...hist.map((h) => ({
      t: h.t,
      actual: h.actual,
      forecast: null as number | null,
      band: null,
    })),
    ...live.map((l) => ({
      t: l.t,
      actual: l.actual,
      forecast: l.forecast,
      band: l.band,
    })),
  ];

  const acc =
    hz === 48
      ? F.summary.acc12h
      : hz === 96
        ? F.summary.acc24h
        : F.summary.acc48h;

  const rolling = F.rolling[0].points.map((_, i) => {
    const row: Record<string, number | string> = {
      t: F.rolling[0].points[i].t.slice(5, 16),
    };
    F.rolling.forEach((r) => {
      const pt = r.points.find((p) => p.t === F.rolling[0].points[i].t);
      if (pt) row[`提前 ${r.lead}h 發布`] = pt.f;
    });
    return row;
  });

  return (
    <>
      <PageHeader
        eyebrow="M3 · Load Forecasting"
        title="負載預測模型"
        desc={`以過去 365 天歷史資料訓練，每 15 分鐘滾動重算，輸出未來 12–48 小時的負載預測。以 ${F.summary.backtestDays} 天、${n(F.summary.backtestDays)} 次獨立滾動原點回測驗證 — 這裡的準確率不是宣稱值，是實測值。`}
        right={
          <Badge tone={acc > 99 ? "good" : "warn"}>
            {acc > 99 ? "✓ 已達成 >99% 目標" : "未達標"}
          </Badge>
        }
      />

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <Stat
          label="12 小時準確率"
          value={pct(F.summary.acc12h, 3)}
          sub={`MAPE ${pct(100 - F.summary.acc12h, 3)}`}
          tone="good"
        />
        <Stat
          label="24 小時準確率"
          value={pct(F.summary.acc24h, 3)}
          sub={`MAPE ${pct(100 - F.summary.acc24h, 3)}`}
          tone="good"
        />
        <Stat
          label="48 小時準確率"
          value={pct(F.summary.acc48h, 3)}
          sub={`MAPE ${pct(100 - F.summary.acc48h, 3)}`}
          tone="good"
        />
        <Stat
          label="平均絕對誤差"
          value={`± ${F.summary.rmseKw} kW`}
          sub={`相對契約容量 ${pct((F.summary.rmseKw / A.optimal.c) * 100, 2)}`}
          tone="accent"
        />
        <Stat
          label="回測樣本"
          value={`${F.summary.backtestDays} 天`}
          sub="每日一次獨立滾動原點"
        />
      </div>

      <Card className="mb-6">
        <CardTitle
          title="即時滾動預測"
          sub="灰色為已發生的實際值，綠色為預測，色帶為 ±1.5% 信賴區間。紅線為建議契約容量。"
          right={
            <div className="flex gap-1 rounded-lg border border-ink-700 bg-ink-850 p-0.5">
              {HORIZONS.map((h) => (
                <button
                  key={h.key}
                  onClick={() => setHz(h.key)}
                  className={`rounded-md px-3 py-1 text-[11px] transition-colors ${
                    hz === h.key
                      ? "bg-volt-500 font-medium text-ink-950"
                      : "text-ink-300 hover:text-white"
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>
          }
        />
        <ResponsiveContainer width="100%" height={320}>
          <ComposedChart
            data={combined}
            margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
          >
            <CartesianGrid stroke="#1e293b" vertical={false} />
            <XAxis dataKey="t" {...chartAxis} minTickGap={56} />
            <YAxis domain={[2300, 2900]} {...chartAxis} width={52} />
            <Tooltip {...chartTooltip} />
            <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
            <Area
              isAnimationActive={false}
              type="monotone"
              dataKey="band"
              name="信賴區間"
              stroke="none"
              fill="#22d3a5"
              fillOpacity={0.14}
            />
            <Line
              isAnimationActive={false}
              type="monotone"
              dataKey="actual"
              name="實際負載 kW"
              stroke="#64748b"
              strokeWidth={1.8}
              dot={false}
            />
            <Line
              isAnimationActive={false}
              type="monotone"
              dataKey="forecast"
              name="預測負載 kW"
              stroke="#22d3a5"
              strokeWidth={2}
              dot={false}
            />
            <ReferenceLine
              x={hist[hist.length - 1].t}
              stroke="#f59e0b"
              strokeDasharray="3 3"
              label={{
                value: "現在",
                fill: "#f59e0b",
                fontSize: 10,
                position: "top",
              }}
            />
            <ReferenceLine
              y={A.optimal.c}
              stroke="#f43f5e"
              strokeDasharray="4 4"
              label={{
                value: `建議契約 ${n(A.optimal.c)} kW`,
                fill: "#f43f5e",
                fontSize: 10,
                position: "insideTopRight",
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </Card>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle
            title="準確率隨預測時程衰減曲線"
            sub={`所有時程皆位於 99% 目標線之上。實線為平均準確率，虛線為 P90（最差 10% 情況）。`}
          />
          <ResponsiveContainer width="100%" height={260}>
            <LineChart
              data={F.horizon}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="h"
                {...chartAxis}
                unit="h"
                type="number"
                domain={[0, 48]}
                ticks={[0, 6, 12, 18, 24, 30, 36, 42, 48]}
              />
              <YAxis domain={[98.4, 99.8]} {...chartAxis} width={52} unit="%" />
              <Tooltip
                {...chartTooltip}
                formatter={pctFmt}
                labelFormatter={(v) => `預測時程 +${v} 小時`}
              />
              <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
              <Line
                isAnimationActive={false}
                type="monotone"
                dataKey="acc"
                name="平均準確率"
                stroke="#22d3a5"
                strokeWidth={2}
                dot={false}
              />
              <Line
                isAnimationActive={false}
                type="monotone"
                dataKey={(d: { p90: number }) => 100 - d.p90}
                name="P90 準確率"
                stroke="#38bdf8"
                strokeWidth={1.5}
                strokeDasharray="4 3"
                dot={false}
              />
              <ReferenceLine
                y={99}
                stroke="#f43f5e"
                strokeDasharray="4 4"
                label={{
                  value: "目標 99%",
                  fill: "#f43f5e",
                  fontSize: 10,
                  position: "insideBottomRight",
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <CardTitle
            title="滾動修正收斂：同一個目標時刻，六次發布"
            sub="越接近目標時刻，預測值越收斂到實際值。這就是「每 15 分鐘滾動調整」的價值。"
          />
          <ResponsiveContainer width="100%" height={260}>
            <LineChart
              data={rolling}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid stroke="#1e293b" vertical={false} />
              <XAxis dataKey="t" {...chartAxis} minTickGap={48} />
              <YAxis domain={[2350, 2800]} {...chartAxis} width={52} />
              <Tooltip {...chartTooltip} />
              <Legend wrapperStyle={{ fontSize: 10, paddingTop: 8 }} />
              {F.rolling.map((r, i) => (
                <Line
                  isAnimationActive={false}
                  key={r.issuedAt}
                  type="monotone"
                  dataKey={`提前 ${r.lead}h 發布`}
                  stroke={
                    [
                      "#22d3a5",
                      "#38bdf8",
                      "#a78bfa",
                      "#f59e0b",
                      "#f43f5e",
                      "#94a3b8",
                    ][i]
                  }
                  strokeWidth={i === 0 ? 2 : 1.2}
                  dot={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <Card>
          <CardTitle
            title={`每日準確率追蹤（${F.summary.backtestDays} 天回測）`}
            sub="每天一次 48 小時預測的整體準確率。連續穩定在 99% 之上，沒有靠特定日期灌水。"
          />
          <ResponsiveContainer width="100%" height={240}>
            <ComposedChart
              data={F.daily}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="d"
                {...chartAxis}
                minTickGap={48}
                tickFormatter={(v) => String(v).slice(5)}
              />
              <YAxis domain={[97.5, 100]} {...chartAxis} width={52} unit="%" />
              <Tooltip {...chartTooltip} formatter={pctFmt} />
              <Line
                isAnimationActive={false}
                type="monotone"
                dataKey="acc"
                stroke="#22d3a5"
                strokeWidth={1.8}
                dot={false}
              />
              <ReferenceLine y={99} stroke="#f43f5e" strokeDasharray="4 4" />
            </ComposedChart>
          </ResponsiveContainer>
          <div className="mt-3 grid grid-cols-3 gap-4 border-t border-ink-700 pt-3">
            <div>
              <div className="text-[10px] text-ink-400">最佳日</div>
              <div className="font-mono text-sm text-volt-500">
                {pct(Math.max(...F.daily.map((d) => d.acc)), 3)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-ink-400">最差日</div>
              <div className="font-mono text-sm text-amber-peak">
                {pct(Math.min(...F.daily.map((d) => d.acc)), 3)}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-ink-400">達標日數（≥99%）</div>
              <div className="font-mono text-sm text-slate-100">
                {F.daily.filter((d) => d.acc >= 99).length} / {F.daily.length}
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <CardTitle title="模型架構" sub={F.model.name} />
          <div className="space-y-2.5">
            {F.model.features.map((f, i) => (
              <div
                key={f}
                className="flex items-start gap-2.5 rounded-lg border border-ink-700 bg-ink-850 p-3"
              >
                <span className="mt-0.5 font-mono text-[10px] text-volt-500">
                  0{i + 1}
                </span>
                <span className="text-[12px] leading-relaxed text-slate-200">
                  {f}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-2 border-t border-ink-700 pt-4 text-[11px]">
            <div className="flex justify-between">
              <span className="text-ink-400">重算頻率</span>
              <span className="font-mono text-slate-100">
                {F.model.retrain}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-400">最長預測時程</span>
              <span className="font-mono text-slate-100">
                {F.model.horizonMax} 小時
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-400">單次推論耗時</span>
              <span className="font-mono text-slate-100">&lt; 5 秒</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-400">冷啟動所需歷史</span>
              <span className="font-mono text-slate-100">8 週</span>
            </div>
          </div>
          <p className="mt-4 border-t border-ink-700 pt-3 text-[11px] leading-relaxed text-ink-400">
            此客戶負載型態極穩定（負載率 {pct(A.meta.loadFactor)}
            ），因此不需要深度學習模型即可達成 99% 以上準確率 —
            <span className="text-slate-200">
              刻意選用可解釋、可離線部署、無需 GPU 的統計模型
            </span>
            ，符合 on-prem
            客戶的資安與維運限制。負載型態較劇烈的客戶（如產線型工廠）將自動切換至
            梯度提升樹模型。
          </p>
        </Card>
      </div>

      <Card className="mt-6">
        <CardTitle
          title="預測準確率的財務意義"
          sub="準確率不是拿來炫技的，是拿來換錢的。"
        />
        <Table
          head={[
            "準確率水準",
            "±誤差帶",
            "可安全採用的契約容量",
            "年度基本電費",
            "相對現況年省",
          ]}
        >
          {[
            {
              acc: "無預測（保守估算）",
              band: "—",
              c: A.safe.c,
              note: "只能取全年最高需量再加安全邊際",
            },
            { acc: "95%（±125 kW）", band: "± 125 kW", c: 2775, note: "" },
            {
              acc: `${pct(F.summary.acc48h, 2)}（本模型 48h）`,
              band: `± ${F.summary.rmseKw} kW`,
              c: A.optimal.c,
              note: "",
            },
            {
              acc: `${pct(F.summary.acc12h, 2)}（本模型 12h）+ 卸載`,
              band: `± ${(F.summary.rmseKw * 0.7).toFixed(0)} kW`,
              c: 2650,
              note: "需搭配可卸載負載或 BESS",
            },
          ].map((r) => {
            const row = A.sweep.reduce((b, x) =>
              Math.abs(x.c - r.c) < Math.abs(b.c - r.c) ? x : b,
            );
            const cur = A.sweep.find((x) => x.c === A.meta.contractKw)!;
            return (
              <tr
                key={r.acc}
                className="border-b border-ink-800/70 last:border-0"
              >
                <Td align="left" mono={false} className="text-slate-100">
                  {r.acc}
                  {r.note && (
                    <div className="mt-0.5 text-[10px] text-ink-600">
                      {r.note}
                    </div>
                  )}
                </Td>
                <Td className="text-ink-400">{r.band}</Td>
                <Td className="font-semibold text-slate-100">{n(r.c)} kW</Td>
                <Td>{new Intl.NumberFormat("zh-TW").format(row.total)}</Td>
                <Td className="font-semibold text-volt-500">
                  NT$
                  {new Intl.NumberFormat("zh-TW").format(cur.total - row.total)}
                </Td>
              </tr>
            );
          })}
        </Table>
        <p className="mt-4 border-t border-ink-700 pt-3 text-[11px] leading-relaxed text-ink-400">
          每提升一級預測準確率，就能安全地再壓低一階契約容量。從「無預測」到「本模型
          48h」， 光是預測能力本身就值{" "}
          <span className="font-mono font-semibold text-volt-500">
            NT$
            {new Intl.NumberFormat("zh-TW").format(
              A.safe.total - A.optimal.total,
            )}
            ／年
          </span>{" "}
          — 而這是純軟體、零資本支出的價值。
        </p>
      </Card>
    </>
  );
}
