import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  ComposedChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { A, F } from "../lib/data";
import { n, nt, ntShort, pct } from "../lib/format";
import { computeFinance, DEFAULT_INPUTS } from "../lib/finance";
import {
  Badge,
  Card,
  CardTitle,
  MoneyCallout,
  PageHeader,
  Stat,
  Table,
  Td,
} from "../components/ui";
import {
  chartAxis,
  chartTooltip,
  labelShortSigned,
  moneyFmt,
  moneyFmtAs,
} from "../components/chart";

const fin = computeFinance(
  A.recommended,
  A.recommended.annualSaving,
  DEFAULT_INPUTS,
);
const contractSaving = A.baseline.basic - A.optimal.total;
const totalSaving = A.baseline.total - A.recommended.annualBill;

const FEATURES = [
  {
    module: "M1",
    feature: "台電 15 分鐘資料自動擷取",
    type: "使能",
    value: 0,
    capex: 0,
    note: "所有分析的前提。本身不直接產生效益，但沒有它下面全部歸零。",
    tone: "slate" as const,
  },
  {
    module: "M1",
    feature: "契約容量最佳化（保守方案 2,800 kW）",
    type: "節約成本",
    value: A.baseline.basic - A.safe.total,
    capex: 0,
    note: "零風險、零資本支出。提交一份台電契約變更申請即可。",
    tone: "good" as const,
  },
  {
    module: "M1+M3",
    feature: "契約再下修至 2,700 kW（需預測告警支撐）",
    type: "節約成本",
    value: A.safe.total - A.optimal.total,
    capex: 0,
    note: "純軟體價值：有可靠的 48h 預測與 LINE 告警，才敢承受 489 個超約區間。",
    tone: "good" as const,
  },
  {
    module: "M2",
    feature: "TOU 帳單還原與稽核",
    type: "風險控制",
    value: 0,
    capex: 0,
    note: "逐月與台電帳單對帳，誤差須 <1%。可攔截台電計費錯誤與費率變更影響。",
    tone: "slate" as const,
  },
  {
    module: "M2",
    feature: "BESS load shifting 分時電價套利",
    type: "節約成本",
    value: A.recommended.annualSaving,
    capex: A.recommended.capex,
    note: `${A.recommended.powerKw} kW / ${n(A.recommended.energyKwh)} kWh，IRR ${A.recommended.irr}%，回收 ${A.recommended.paybackYears} 年。`,
    tone: "accent" as const,
  },
  {
    module: "M3",
    feature: "負載預測（12–48h，>99% 準確率）",
    type: "使能",
    value: 0,
    capex: 0,
    note: `價值已計入上方契約下修項。實測 12h ${pct(F.summary.acc12h, 2)}、48h ${pct(F.summary.acc48h, 2)}。`,
    tone: "slate" as const,
  },
  {
    module: "M3",
    feature: "LINE 超約告警與卸載",
    type: "風險控制",
    value: A.optimal.penalty,
    capex: 0,
    note: "成功攔截每一次尖點即可完全避免超約罰款。此為風險避免值，不與上方重複計列。",
    tone: "warn" as const,
  },
  {
    module: "M4",
    feature: "On-Prem 地端部署能力",
    type: "使能",
    value: 0,
    capex: 0,
    note: "電信／金融／半導體客戶的資安門檻。沒有它，這些客戶連提案階段都進不去。",
    tone: "slate" as const,
  },
  {
    module: "P2",
    feature: "智能即時調度 Intelligent Dispatch",
    type: "保留",
    value: 0,
    capex: 0,
    note: `預估可再提升 8–15%（${ntShort(A.recommended.annualSaving * 0.08)} ~ ${ntShort(A.recommended.annualSaving * 0.15)}），純軟體升級。`,
    tone: "violet" as const,
  },
];

export default function Value() {
  const cum15 = fin.rows.map((r) => ({
    year: r.year,
    BESS累計: r.cumulative,
    契約最佳化累計: contractSaving * r.year,
    合計累計: r.cumulative + contractSaving * r.year,
  }));

  // True waterfall: `base` is an invisible pedestal, `v` is the visible segment.
  // The y-domain starts just below the post-optimisation bill so the two
  // deduction steps stay legible against a ~NT$99M column.
  const afterContract = A.baseline.total - contractSaving;
  const waterfall = [
    {
      name: "現行年電費",
      base: 0,
      v: A.baseline.total,
      delta: A.baseline.total,
      color: "#475569",
    },
    {
      name: "契約最佳化",
      base: afterContract,
      v: contractSaving,
      delta: -contractSaving,
      color: "#22d3a5",
    },
    {
      name: "BESS 套利",
      base: A.recommended.annualBill,
      v: A.recommended.annualSaving,
      delta: -A.recommended.annualSaving,
      color: "#38bdf8",
    },
    {
      name: "最佳化後年電費",
      base: 0,
      v: A.recommended.annualBill,
      delta: A.recommended.annualBill,
      color: "#f59e0b",
    },
  ];
  const wfFloor = Math.floor((A.recommended.annualBill * 0.985) / 1e6) * 1e6;

  return (
    <>
      <PageHeader
        eyebrow="Financial Summary"
        title="財務效益總表"
        desc={`每一項軟體功能對應一個可稽核的財務數字。所有金額皆由客戶真實的 ${n(A.meta.intervals)} 筆 15 分鐘用電資料，套用台電 ${A.meta.rateVersion} 費率逐區間重算而得，可與台電帳單逐月對帳驗證。`}
        right={<Badge tone="good">全部數字可回溯至原始資料</Badge>}
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-4">
        <MoneyCallout
          label="年度總節省（相對現況）"
          amount={nt(totalSaving)}
          note={`占現行年電費 ${nt(A.baseline.total)} 的 ${pct((totalSaving / A.baseline.total) * 100, 2)}。`}
        />
        <MoneyCallout
          label="零資本支出即可實現"
          amount={nt(contractSaving)}
          tone="accent"
          note="契約容量最佳化。不需買任何硬體，第一個帳單週期就見效。"
        />
        <MoneyCallout
          label="總投資金額"
          amount={ntShort(A.recommended.capex)}
          tone="warn"
          note={`${A.recommended.powerKw} kW / ${n(A.recommended.energyKwh)} kWh BESS，含 PCS 與安裝。`}
        />
        <MoneyCallout
          label="15 年累計淨效益"
          amount={ntShort(fin.lifetimeNet + contractSaving * 15)}
          note={`BESS 淨效益 ${ntShort(fin.lifetimeNet)} + 契約最佳化 ${ntShort(contractSaving * 15)}。`}
        />
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <Stat
          label="IRR"
          value={pct((fin.irr ?? 0) * 100)}
          tone={(fin.irr ?? 0) > 0.06 ? "good" : "warn"}
          sub="BESS 投資，15 年"
        />
        <Stat
          label="回收年限"
          value={`${fin.paybackYears?.toFixed(1)} 年`}
          tone="accent"
        />
        <Stat
          label="NPV"
          value={ntShort(fin.npv)}
          tone={fin.npv >= 0 ? "good" : "bad"}
          sub={`折現率 ${pct(DEFAULT_INPUTS.discountRate * 100, 0)}`}
        />
        <Stat
          label="LCOS 度電成本"
          value={`${fin.lcos.toFixed(2)} 元`}
          sub={`尖離峰價差 ${(A.rates.energy.S.peak - A.rates.energy.S.off).toFixed(2)} 元`}
        />
        <Stat
          label="48h 預測準確率"
          value={pct(F.summary.acc48h, 2)}
          tone="good"
          sub={`目標 99%，超標 ${pct(F.summary.acc48h - 99, 2)}`}
        />
        <Stat
          label="契約容量下修"
          value={`${n(A.meta.contractKw - A.recommended.contractKw)} kW`}
          sub={`${n(A.meta.contractKw)} → ${n(A.recommended.contractKw)} kW`}
          tone="accent"
        />
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle
            title="年度電費瀑布圖"
            sub={`縱軸自 ${ntShort(wfFloor)} 起算，否則兩段扣減在近億元的柱子旁看不見。`}
          />
          <ResponsiveContainer width="100%" height={280}>
            <BarChart
              data={waterfall}
              margin={{ top: 28, right: 12, left: 8, bottom: 4 }}
            >
              <CartesianGrid stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="name"
                {...chartAxis}
                interval={0}
                tick={{ fill: "#94a3b8", fontSize: 10 }}
              />
              <YAxis
                {...chartAxis}
                width={72}
                domain={[wfFloor, A.baseline.total * 1.004]}
                tickFormatter={(v) => `${(Number(v) / 1e6).toFixed(1)}M`}
              />
              <Tooltip {...chartTooltip} formatter={moneyFmtAs("金額")} />
              <Bar
                isAnimationActive={false}
                dataKey="base"
                stackId="w"
                fill="transparent"
                tooltipType="none"
              />
              <Bar
                isAnimationActive={false}
                dataKey="v"
                stackId="w"
                radius={[4, 4, 0, 0]}
              >
                {waterfall.map((w, i) => (
                  <Cell key={i} fill={w.color} />
                ))}
                <LabelList
                  dataKey="delta"
                  position="top"
                  formatter={labelShortSigned}
                  style={{
                    fill: "#e2e8f0",
                    fontSize: 10,
                    fontFamily: "var(--font-mono)",
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <p className="mt-2 text-[11px] leading-relaxed text-ink-400">
            注意扣減項的量級：年電費近一億，節省約{" "}
            {pct((totalSaving / A.baseline.total) * 100, 1)}
            。看似比例不高，但絕對金額 {nt(totalSaving)}／年、15 年逾{" "}
            {ntShort(totalSaving * 15)} — 而其中{" "}
            <span className="font-semibold text-volt-500">
              {nt(contractSaving)} 完全不需要投資
            </span>
            。
          </p>
        </Card>

        <Card>
          <CardTitle
            title="15 年累計淨效益軌跡"
            sub="契約最佳化從第一年就是純利；BESS 需 7.2 年回本後才轉正。"
          />
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart
              data={cum15}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid stroke="#1e293b" vertical={false} />
              <XAxis dataKey="year" {...chartAxis} unit=" 年" />
              <YAxis
                {...chartAxis}
                width={64}
                tickFormatter={(v) => `${(Number(v) / 1e6).toFixed(0)}M`}
              />
              <Tooltip {...chartTooltip} formatter={moneyFmt} />
              <ReferenceLine y={0} stroke="#475569" />
              <Line
                isAnimationActive={false}
                type="monotone"
                dataKey="契約最佳化累計"
                stroke="#22d3a5"
                strokeWidth={2}
                dot={false}
              />
              <Line
                isAnimationActive={false}
                type="monotone"
                dataKey="BESS累計"
                stroke="#38bdf8"
                strokeWidth={2}
                dot={false}
              />
              <Line
                isAnimationActive={false}
                type="monotone"
                dataKey="合計累計"
                stroke="#f59e0b"
                strokeWidth={2.5}
                dot={{ r: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
          <div className="mt-3 flex gap-4 border-t border-ink-700 pt-3 text-[11px]">
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-volt-500" />
              <span className="text-ink-400">契約最佳化（零投資）</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-sky-mid" />
              <span className="text-ink-400">BESS 淨現金流</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-amber-peak" />
              <span className="text-ink-400">合計</span>
            </span>
          </div>
        </Card>
      </div>

      <Card className="mb-6">
        <CardTitle
          title="功能 × 財務效益對照表"
          sub="「使能」項目本身不直接產生現金流，但缺了它上下游的效益就無法實現 — 明確標示，避免重複計列。"
        />
        <Table
          head={["模組", "功能", "效益類型", "年度金額", "所需投資", "說明"]}
        >
          {FEATURES.map((f) => (
            <tr
              key={f.feature}
              className="border-b border-ink-800/70 last:border-0"
            >
              <Td align="left">
                <Badge tone={f.module === "P2" ? "violet" : "slate"}>
                  {f.module}
                </Badge>
              </Td>
              <Td align="left" mono={false} className="text-slate-100">
                {f.feature}
              </Td>
              <Td>
                <Badge tone={f.tone}>{f.type}</Badge>
              </Td>
              <Td
                className={
                  f.value > 0 ? "font-semibold text-volt-500" : "text-ink-600"
                }
              >
                {f.value > 0 ? nt(f.value) : "—"}
              </Td>
              <Td className={f.capex > 0 ? "text-amber-peak" : "text-ink-600"}>
                {f.capex > 0 ? ntShort(f.capex) : "零"}
              </Td>
              <Td
                align="left"
                mono={false}
                className="max-w-[320px] text-[11px] leading-relaxed text-ink-400"
              >
                {f.note}
              </Td>
            </tr>
          ))}
          <tr className="border-t-2 border-ink-700 bg-ink-850/50">
            <Td align="left" />
            <Td
              align="left"
              mono={false}
              className="font-semibold text-slate-100"
            >
              合計（不重複計列）
            </Td>
            <Td />
            <Td className="text-base font-semibold text-volt-500">
              {nt(totalSaving)}
            </Td>
            <Td className="font-semibold text-amber-peak">
              {ntShort(A.recommended.capex)}
            </Td>
            <Td align="left" mono={false} className="text-[11px] text-ink-400">
              超約罰款避免值（{nt(A.optimal.penalty)}
              ）為風險避免，已內含於契約方案的期望值中，故不另計。
            </Td>
          </tr>
        </Table>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle
            title="導入時程與見效節奏"
            sub="錢不是等到全部做完才進來 — 第一筆在第 1 個月就落袋。"
          />
          <div className="space-y-3">
            {[
              {
                w: "第 1–2 週",
                t: "資料擷取與診斷",
                v: "產出契約容量診斷書",
                money: 0,
              },
              {
                w: "第 3–4 週",
                t: "提交台電契約變更申請",
                v: `年省 ${nt(contractSaving)} 開始計時`,
                money: contractSaving,
              },
              {
                w: "第 2–3 月",
                t: "預測模型上線 + LINE 告警",
                v: "保護契約下修不被罰款侵蝕",
                money: 0,
              },
              {
                w: "第 3–6 月",
                t: "BESS 建置與併聯",
                v: `再加 ${nt(A.recommended.annualSaving)}／年`,
                money: A.recommended.annualSaving,
              },
              {
                w: "第 7 月起",
                t: "全系統穩定運轉",
                v: `合計年省 ${nt(totalSaving)}`,
                money: totalSaving,
              },
            ].map((s, i) => (
              <div key={s.w} className="flex gap-3.5">
                <div className="flex flex-col items-center">
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[10px] ${
                      s.money > 0
                        ? "bg-volt-500 text-ink-950"
                        : "bg-ink-700 text-ink-300"
                    }`}
                  >
                    {i + 1}
                  </div>
                  {i < 4 && <div className="mt-1 w-px flex-1 bg-ink-700" />}
                </div>
                <div className="flex-1 pb-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[13px] font-medium text-slate-100">
                      {s.t}
                    </span>
                    <span className="font-mono text-[10px] text-ink-400">
                      {s.w}
                    </span>
                  </div>
                  <div
                    className={`mt-0.5 text-[11px] ${s.money > 0 ? "text-volt-500" : "text-ink-400"}`}
                  >
                    {s.v}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardTitle
            title="數字的可信度：這些假設會改變結論"
            sub="不藏在附註裡 — 直接列出來，讓客戶自己判斷。"
          />
          <Table head={["假設", "採用值", "信心", "影響"]}>
            {[
              {
                a: "台電費率版本",
                v: A.meta.rateVersion,
                c: "高",
                i: "須與客戶實際帳單對帳確認",
                tone: "good" as const,
              },
              {
                a: "未來負載型態不變",
                v: "沿用過去 365 天",
                c: "中",
                i: "機房擴充會直接推翻契約容量結論",
                tone: "warn" as const,
              },
              {
                a: "電池單價",
                v: `${n(A.assumptions.capexPerKwh)} 元/kWh`,
                c: "中",
                i: `4,500 元時 IRR 升至 14%，8,500 元時降至 1.7%`,
                tone: "warn" as const,
              },
              {
                a: "往返效率 / DoD",
                v: `${pct(A.assumptions.roundTripEff * 100, 0)} / ${pct(A.assumptions.dod * 100, 0)}`,
                c: "高",
                i: "LFP 系統典型值",
                tone: "good" as const,
              },
              {
                a: "電價年漲幅 / 折現率",
                v: `${pct(A.assumptions.tariffEscalation * 100, 0)} / ${pct(A.assumptions.discountRate * 100, 0)}`,
                c: "中",
                i: "應由客戶財務部門指定",
                tone: "warn" as const,
              },
              {
                a: "客戶具備可卸載負載",
                v: "假設具備",
                c: "低",
                i: "機房若不可中斷，最佳契約須退回 2,800 kW",
                tone: "bad" as const,
              },
              {
                a: "dReg 輔助服務收益",
                v: "計為 0",
                c: "高",
                i: "已查證結清價連續 700 天以上為 0 元",
                tone: "good" as const,
              },
            ].map((r) => (
              <tr
                key={r.a}
                className="border-b border-ink-800/70 last:border-0"
              >
                <Td align="left" mono={false} className="text-slate-100">
                  {r.a}
                </Td>
                <Td align="left" className="text-[11px] text-ink-300">
                  {r.v}
                </Td>
                <Td>
                  <Badge tone={r.tone}>{r.c}</Badge>
                </Td>
                <Td
                  align="left"
                  mono={false}
                  className="max-w-[220px] text-[11px] leading-relaxed text-ink-400"
                >
                  {r.i}
                </Td>
              </tr>
            ))}
          </Table>
        </Card>
      </div>
    </>
  );
}
