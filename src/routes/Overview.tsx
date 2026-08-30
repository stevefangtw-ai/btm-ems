import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  Legend,
  Line,
  ComposedChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Link } from "react-router-dom";
import { A, F, PERIOD_COLOR, PERIOD_LABEL } from "../lib/data";
import { kwh, monthLabel, n, nt, ntShort, pct } from "../lib/format";
import {
  Badge,
  Card,
  CardTitle,
  MoneyCallout,
  PageHeader,
  Stat,
} from "../components/ui";
import { chartAxis, chartTooltip } from "../components/chart";

const totalSaving = A.baseline.total - A.recommended.annualBill;

export default function Overview() {
  const monthly = A.baseline.months.map((m) => ({
    month: monthLabel(m.month),
    尖峰: Math.round((m.kwh.peak ?? 0) / 1000),
    半尖峰: Math.round((m.kwh.mid ?? 0) / 1000),
    週六半尖峰: Math.round((m.kwh.sat ?? 0) / 1000),
    離峰: Math.round((m.kwh.off ?? 0) / 1000),
    maxKw: m.maxKw,
  }));

  const shape = A.shape.SWD.map((p, i) => ({
    t: p.t,
    夏月平日: p.avg,
    非夏月平日: A.shape.NWD[i].avg,
    夏月假日: A.shape.SWE[i].avg,
  }));

  const kwhSplit = (["peak", "mid", "sat", "off"] as const).map((k) => ({
    name: PERIOD_LABEL[k],
    kwh: A.baseline.kwhByPeriod[k],
    cost:
      A.baseline.kwhByPeriod[k] *
      (k === "peak" ? A.rates.energy.S.peak : A.rates.energy.S[k]),
    color: PERIOD_COLOR[k],
  }));

  return (
    <>
      <PageHeader
        eyebrow="Operations Overview"
        title="總覽儀表板"
        desc={`${A.meta.customer}　電號 ${A.meta.meterId}　${A.meta.tariff}。以 ${n(A.meta.intervals)} 筆 15 分鐘實測資料（${A.meta.from.slice(0, 10)} – ${A.meta.to.slice(0, 10)}）為基礎，全部數字皆由原始資料重算，非估算值。`}
        right={
          <div className="flex flex-col items-end gap-2">
            <Badge tone="good">
              <span className="pulse-dot mr-1.5">●</span>資料同步正常
            </Badge>
            <span className="font-mono text-[11px] text-ink-400">
              {A.meta.rateVersion}
            </span>
          </div>
        }
      />

      <div className="mb-6 grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-volt-500/20 bg-volt-500/[0.05] px-4 py-3">
          <div className="flex items-center justify-between text-[11px] text-ink-400">
            <span>預測模型</span>
            <Badge tone="good">已通過目標</Badge>
          </div>
          <div className="mt-1.5 font-mono text-lg font-semibold text-volt-500">
            99.16%{" "}
            <span className="text-xs font-normal text-ink-400">@ 48h</span>
          </div>
          <div className="mt-1 text-[11px] text-ink-400">
            88 天 rolling-origin backtest · 每 15 分鐘更新
          </div>
        </div>
        <div className="rounded-xl border border-amber-peak/20 bg-amber-peak/[0.05] px-4 py-3">
          <div className="flex items-center justify-between text-[11px] text-ink-400">
            <span>營運風險</span>
            <Badge tone="warn">需確認</Badge>
          </div>
          <div className="mt-1.5 font-mono text-lg font-semibold text-amber-peak">
            可卸載負載未盤點
          </div>
          <div className="mt-1 text-[11px] text-ink-400">
            機房不可中斷負載會直接改變 BESS 與契約建議
          </div>
        </div>
        <div className="rounded-xl border border-violet-off/20 bg-violet-off/[0.05] px-4 py-3">
          <div className="flex items-center justify-between text-[11px] text-ink-400">
            <span>資料邊界</span>
            <Badge tone="violet">Demo / 模擬</Badge>
          </div>
          <div className="mt-1.5 font-mono text-lg font-semibold text-violet-off">
            35,040 筆
          </div>
          <div className="mt-1 text-[11px] text-ink-400">
            台電 CSV 匯入完成；帳單、LINE、控制命令尚未接生產 API
          </div>
        </div>
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <MoneyCallout
          label="① 契約容量最佳化（零資本支出，立即可執行）"
          amount={`${ntShort(A.baseline.basic - A.optimal.total)} / 年`}
          note={`契約容量 ${n(A.meta.contractKw)} kW → ${n(A.optimal.c)} kW。全年最高需量僅 ${n(A.meta.peakKw)} kW，多買的 ${n(A.meta.contractKw - A.meta.peakKw)} kW 一次都沒用到。`}
        />
        <MoneyCallout
          label="② BESS 儲能套利（Peak Shaving + Load Shifting）"
          amount={`${ntShort(A.recommended.annualSaving)} / 年`}
          tone="accent"
          note={`建議 ${A.recommended.powerKw} kW / ${n(A.recommended.energyKwh)} kWh，投資 ${ntShort(A.recommended.capex)}，回收 ${A.recommended.paybackYears} 年，IRR ${A.recommended.irr}%。`}
        />
        <MoneyCallout
          label="③ 合計年度效益（相對現況）"
          amount={`${ntShort(totalSaving)} / 年`}
          tone="warn"
          note={`占現行年電費 ${nt(A.baseline.total)} 的 ${pct((totalSaving / A.baseline.total) * 100, 2)}；15 年累計效益逾 ${ntShort(totalSaving * 15)}。`}
        />
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Stat
          label="年用電量"
          value={kwh(A.meta.annualKwh)}
          sub={`${n(A.meta.intervals)} 個 15 分鐘區間`}
        />
        <Stat
          label="最高需量"
          value={`${n(A.meta.peakKw)} kW`}
          sub={A.meta.peakAt.slice(0, 16)}
          tone="warn"
        />
        <Stat
          label="契約使用率"
          value={pct(A.meta.contractUtil)}
          sub={`契約 ${n(A.meta.contractKw)} kW　閒置 ${n(A.meta.contractKw - A.meta.peakKw)} kW`}
          tone="bad"
          hint="最高需量 ÷ 契約容量。低於 95% 代表契約買太多。"
        />
        <Stat
          label="負載率"
          value={pct(A.meta.loadFactor)}
          sub="機房型平坦負載"
          tone="accent"
          hint="平均需量 ÷ 最高需量。越高代表峰谷差越小，傳統削峰價值越低。"
        />
        <Stat
          label="48h 預測準確率"
          value={pct(F.summary.acc48h, 2)}
          sub={`${F.summary.backtestDays} 天滾動回測`}
          tone="good"
        />
        <Stat
          label="現行年電費"
          value={ntShort(A.baseline.total)}
          sub={`基本 ${ntShort(A.baseline.basic)}　流動 ${ntShort(A.baseline.energy)}`}
        />
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardTitle
            title="每月用電量分時段結構與最高需量"
            sub="堆疊為各時段用電（MWh），折線為當月最高 15 分鐘需量（kW）；紅線為現行契約容量。"
          />
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart
              data={monthly}
              margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid stroke="#1e293b" vertical={false} />
              <XAxis dataKey="month" {...chartAxis} />
              <YAxis yAxisId="l" {...chartAxis} unit=" MWh" width={64} />
              <YAxis
                yAxisId="r"
                orientation="right"
                domain={[2200, 3250]}
                {...chartAxis}
                width={52}
              />
              <Tooltip {...chartTooltip} />
              <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
              <Bar
                isAnimationActive={false}
                yAxisId="l"
                dataKey="離峰"
                stackId="a"
                fill={PERIOD_COLOR.off}
              />
              <Bar
                isAnimationActive={false}
                yAxisId="l"
                dataKey="週六半尖峰"
                stackId="a"
                fill={PERIOD_COLOR.sat}
              />
              <Bar
                isAnimationActive={false}
                yAxisId="l"
                dataKey="半尖峰"
                stackId="a"
                fill={PERIOD_COLOR.mid}
              />
              <Bar
                isAnimationActive={false}
                yAxisId="l"
                dataKey="尖峰"
                stackId="a"
                fill={PERIOD_COLOR.peak}
                radius={[3, 3, 0, 0]}
              />
              <Line
                isAnimationActive={false}
                yAxisId="r"
                type="monotone"
                dataKey="maxKw"
                name="最高需量 kW"
                stroke="#e2e8f0"
                strokeWidth={2}
                dot={{ r: 2.5, fill: "#e2e8f0" }}
              />
              <ReferenceLine
                yAxisId="r"
                y={A.meta.contractKw}
                stroke="#f43f5e"
                strokeDasharray="4 4"
                label={{
                  value: "契約 3,150 kW",
                  fill: "#f43f5e",
                  fontSize: 10,
                  position: "right",
                }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <CardTitle
            title="用電量 vs 電費分布"
            sub="離峰用電最多，尖峰用電最少 — 但尖峰單價是離峰的 3.7 倍。"
          />
          <div className="space-y-4">
            {kwhSplit.map((s) => {
              const kwhPct = (s.kwh / A.meta.annualKwh) * 100;
              const costPct =
                (s.cost / kwhSplit.reduce((a, b) => a + b.cost, 0)) * 100;
              return (
                <div key={s.name}>
                  <div className="mb-1.5 flex items-baseline justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-slate-200">
                      <span
                        className="h-2 w-2 rounded-sm"
                        style={{ backgroundColor: s.color }}
                      />
                      {s.name}
                    </span>
                    <span className="font-mono text-ink-400">{kwh(s.kwh)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-800">
                      <div
                        className="h-full rounded-full opacity-40"
                        style={{
                          width: `${kwhPct}%`,
                          backgroundColor: s.color,
                        }}
                      />
                    </div>
                    <span className="w-10 text-right font-mono text-[10px] text-ink-400">
                      {kwhPct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-800">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${costPct}%`,
                          backgroundColor: s.color,
                        }}
                      />
                    </div>
                    <span className="w-10 text-right font-mono text-[10px] text-slate-200">
                      {costPct.toFixed(0)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-4 border-t border-ink-700 pt-3 text-[11px] leading-relaxed text-ink-400">
            上排＝用電佔比（淡），下排＝電費佔比（實）。尖峰只佔 7.8%
            的度數卻吃掉 16.2% 的流動電費 — 這正是 load shifting 的獲利空間。
          </p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle
            title="典型日負載曲線（15 分鐘平均）"
            sub="峰谷差僅約 100 kW — 極平坦的機房型負載，傳統削峰空間有限，價值來自分時電價套利。"
          />
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart
              data={shape}
              margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="gs" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22d3a5" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#22d3a5" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1e293b" vertical={false} />
              <XAxis dataKey="t" {...chartAxis} interval={11} />
              <YAxis domain={[2300, 2750]} {...chartAxis} width={52} />
              <Tooltip {...chartTooltip} />
              <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
              <Area
                isAnimationActive={false}
                type="monotone"
                dataKey="夏月平日"
                stroke="#22d3a5"
                strokeWidth={2}
                fill="url(#gs)"
              />
              <Line
                isAnimationActive={false}
                type="monotone"
                dataKey="非夏月平日"
                stroke="#38bdf8"
                strokeWidth={1.5}
                dot={false}
              />
              <Line
                isAnimationActive={false}
                type="monotone"
                dataKey="夏月假日"
                stroke="#a78bfa"
                strokeWidth={1.5}
                strokeDasharray="3 3"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <CardTitle
            title="負載延時曲線 (Load Duration Curve)"
            sub="橫軸為全年時間佔比。曲線在 2,700 kW 附近幾乎垂直落下 — 代表只要能處理極少數尖點，契約就能大幅下修。"
          />
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart
              data={A.ldc}
              margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="gl" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1e293b" vertical={false} />
              <XAxis dataKey="pct" {...chartAxis} unit="%" />
              <YAxis domain={[2000, 3250]} {...chartAxis} width={52} />
              <Tooltip {...chartTooltip} />
              <Area
                isAnimationActive={false}
                type="monotone"
                dataKey="kw"
                name="需量 kW"
                stroke="#38bdf8"
                strokeWidth={2}
                fill="url(#gl)"
              />
              <ReferenceLine
                y={A.meta.contractKw}
                stroke="#f43f5e"
                strokeDasharray="4 4"
                label={{
                  value: "現行 3,150",
                  fill: "#f43f5e",
                  fontSize: 10,
                  position: "insideTopRight",
                }}
              />
              <ReferenceLine
                y={A.optimal.c}
                stroke="#22d3a5"
                strokeDasharray="4 4"
                label={{
                  value: `建議 ${A.optimal.c}`,
                  fill: "#22d3a5",
                  fontSize: 10,
                  position: "insideBottomRight",
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card className="mt-6">
        <CardTitle
          title="下一步"
          sub="每個模組都連結到可稽核的財務數字。"
          right={
            <Link
              to="/value"
              className="rounded-lg bg-volt-500 px-3.5 py-2 text-xs font-semibold text-ink-950 transition-opacity hover:opacity-90"
            >
              查看財務效益總表 →
            </Link>
          }
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              to: "/contract",
              t: "契約容量最佳化",
              d: `年省 ${ntShort(A.baseline.basic - A.optimal.total)}`,
              tone: "good" as const,
            },
            {
              to: "/bess",
              t: "BESS 投資試算",
              d: `IRR ${A.recommended.irr}%　回收 ${A.recommended.paybackYears} 年`,
              tone: "accent" as const,
            },
            {
              to: "/forecast",
              t: "負載預測模型",
              d: `12h ${pct(F.summary.acc12h, 2)} 準確率`,
              tone: "good" as const,
            },
            {
              to: "/alerts",
              t: "LINE 超約告警",
              d: "五級預警　提前 12 小時",
              tone: "warn" as const,
            },
          ].map((c) => (
            <Link
              key={c.to}
              to={c.to}
              className="rounded-lg border border-ink-700 bg-ink-850 p-4 transition-colors hover:border-volt-500/40 hover:bg-ink-800"
            >
              <div className="text-sm font-medium text-slate-100">{c.t}</div>
              <div className="mt-1.5">
                <Badge tone={c.tone}>{c.d}</Badge>
              </div>
            </Link>
          ))}
        </div>
      </Card>
    </>
  );
}
