import { useMemo, useState } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { A, PERIOD_COLOR } from "../lib/data";
import { n, nt, ntShort, pct } from "../lib/format";
import {
  computeFinance,
  DEFAULT_INPUTS,
  type FinanceInputs,
} from "../lib/finance";
import {
  Badge,
  Card,
  CardTitle,
  MoneyCallout,
  PageHeader,
  Slider,
  Stat,
  Table,
  Td,
} from "../components/ui";
import { chartAxis, chartTooltip, moneyFmt, num } from "../components/chart";

export default function Bess() {
  const [sysIdx, setSysIdx] = useState(
    A.bessSweep.findIndex(
      (b) =>
        b.energyKwh === A.recommended.energyKwh &&
        b.powerKw === A.recommended.powerKw,
    ),
  );
  const [inputs, setInputs] = useState<FinanceInputs>(DEFAULT_INPUTS);
  const sys = A.bessSweep[sysIdx] ?? A.recommended;

  const fin = useMemo(
    () => computeFinance(sys, sys.annualSaving, inputs),
    [sys, inputs],
  );
  const set = <K extends keyof FinanceInputs>(k: K, v: FinanceInputs[K]) =>
    setInputs((p) => ({ ...p, [k]: v }));

  const cumChart = [
    { year: 0, 累計淨現金流: -fin.netCapex, 當年淨額: 0 },
  ].concat(
    fin.rows.map((r) => ({
      year: r.year,
      累計淨現金流: r.cumulative,
      當年淨額: r.net,
    })),
  );

  const day = A.dispatchDay.rows;
  const frontier = A.bessSweep.map((b) => ({
    capex: b.capex / 1e6,
    saving: b.annualSaving,
    irr: b.irr ?? 0,
    label: `${b.powerKw}kW/${b.energyKwh}kWh`,
    z: b.energyKwh,
  }));

  return (
    <>
      <PageHeader
        eyebrow="M2 · BESS Investment"
        title="BESS 投資試算：Peak Shaving + Load Shifting"
        desc="以客戶真實的 35,040 筆負載資料逐 15 分鐘模擬電池調度，套用台電三段式電價還原節省金額，再算出 IRR、NPV、回收年限與度電成本。所有假設全部開放調整。"
        right={
          <Badge tone="accent">{A.assumptions.lifeYears} 年財務模型</Badge>
        }
      />

      <div className="mb-6 rounded-xl border border-amber-peak/25 bg-amber-peak/[0.05] p-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 text-amber-peak">◆</span>
          <div className="text-[12px] leading-relaxed text-ink-300">
            <span className="font-semibold text-amber-peak">
              此案的關鍵物理限制　
            </span>
            客戶負載率高達 {pct(A.meta.loadFactor)}，峰谷差僅約 100 kW —
            <span className="font-semibold text-slate-100">
              {" "}
              傳統 peak shaving 幾乎無利可圖
            </span>
            ，獲利完全來自夏月尖峰／離峰{" "}
            <span className="font-mono font-semibold text-slate-100">
              {(A.rates.energy.S.peak - A.rates.energy.S.off).toFixed(2)} 元／度
            </span>{" "}
            的價差套利。但離峰時段基載已達 ~2,450 kW，
            <span className="font-semibold text-slate-100">
              充電功率被契約容量上限箝制
            </span>
            ，因此契約容量與電池容量必須共同最佳化 ——
            這也是為何最佳解的契約容量會回升到 {n(sys.contractKw)} kW。
          </div>
        </div>
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-4">
        <MoneyCallout
          label="年度電費節省"
          amount={nt(sys.annualSaving)}
          note={`相對「契約已最佳化、無儲能」的 ${nt(A.baseline.total - (A.baseline.basic - A.optimal.total))} 基準。`}
        />
        <MoneyCallout
          label={`IRR（${inputs.lifeYears} 年）`}
          amount={fin.irr === null ? "N/A" : pct(fin.irr * 100)}
          tone={fin.irr !== null && fin.irr > 0.08 ? "good" : "warn"}
          note={`折現率 ${pct(inputs.discountRate * 100, 0)}　NPV ${ntShort(fin.npv)}`}
        />
        <MoneyCallout
          label="投資回收年限"
          amount={
            fin.paybackYears === null
              ? "> 壽命"
              : `${fin.paybackYears.toFixed(1)} 年`
          }
          tone="accent"
          note={`淨投資 ${ntShort(fin.netCapex)}${inputs.subsidyPct > 0 ? `（已扣除 ${pct(inputs.subsidyPct * 100, 0)} 補助）` : ""}`}
        />
        <MoneyCallout
          label="度電成本 LCOS"
          amount={`${fin.lcos.toFixed(2)} 元/度`}
          tone="warn"
          note={`須低於尖峰離峰價差 ${(A.rates.energy.S.peak - A.rates.energy.S.off).toFixed(2)} 元才有套利空間。`}
        />
      </div>

      <div className="mb-6 grid gap-4 xl:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          <Card>
            <CardTitle title="系統規格" sub="從模擬過的組合中挑選。" />
            <div className="space-y-1.5">
              {A.bessSweep.map((b, i) => (
                <button
                  key={i}
                  onClick={() => setSysIdx(i)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                    i === sysIdx
                      ? "border-volt-500/50 bg-volt-500/[0.08]"
                      : "border-ink-700 bg-ink-850 hover:border-ink-600"
                  }`}
                >
                  <span className="font-mono text-[11px] text-slate-100">
                    {b.powerKw} kW / {n(b.energyKwh)} kWh
                  </span>
                  <span
                    className={`font-mono text-[11px] font-semibold ${
                      (b.irr ?? 0) >= 6
                        ? "text-volt-500"
                        : (b.irr ?? 0) >= 3
                          ? "text-amber-peak"
                          : "text-rose-peak"
                    }`}
                  >
                    IRR {b.irr}%
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <CardTitle
              title="財務假設"
              sub="拖曳即時重算 IRR / NPV / 回收年限。"
            />
            <div className="space-y-4">
              <Slider
                label="電池單價"
                value={inputs.capexPerKwh}
                min={3000}
                max={12000}
                step={250}
                onChange={(v) => set("capexPerKwh", v)}
                display={`${n(inputs.capexPerKwh)} 元/kWh`}
              />
              <Slider
                label="PCS 及安裝單價"
                value={inputs.capexPerKw}
                min={2000}
                max={8000}
                step={200}
                onChange={(v) => set("capexPerKw", v)}
                display={`${n(inputs.capexPerKw)} 元/kW`}
              />
              <Slider
                label="政府補助比例"
                value={inputs.subsidyPct * 100}
                min={0}
                max={50}
                step={5}
                onChange={(v) => set("subsidyPct", v / 100)}
                display={pct(inputs.subsidyPct * 100, 0)}
              />
              <Slider
                label="折現率"
                value={inputs.discountRate * 100}
                min={2}
                max={12}
                step={0.5}
                onChange={(v) => set("discountRate", v / 100)}
                display={pct(inputs.discountRate * 100, 1)}
              />
              <Slider
                label="電價年漲幅"
                value={inputs.escalation * 100}
                min={0}
                max={6}
                step={0.5}
                onChange={(v) => set("escalation", v / 100)}
                display={pct(inputs.escalation * 100, 1)}
              />
              <Slider
                label="電池年衰減率"
                value={inputs.degradation * 100}
                min={1}
                max={5}
                step={0.25}
                onChange={(v) => set("degradation", v / 100)}
                display={pct(inputs.degradation * 100, 2)}
              />
              <Slider
                label="專案年限"
                value={inputs.lifeYears}
                min={8}
                max={20}
                step={1}
                onChange={(v) => set("lifeYears", v)}
                display={`${inputs.lifeYears} 年`}
              />
            </div>
            <button
              onClick={() => setInputs(DEFAULT_INPUTS)}
              className="mt-4 w-full rounded-lg border border-ink-700 py-2 text-[11px] text-ink-300 transition-colors hover:border-ink-600 hover:text-white"
            >
              還原預設假設
            </button>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardTitle
              title={`典型夏月工作日調度模擬（${A.dispatchDay.date}）`}
              sub="背景色帶為分時電價時段。離峰（紫）壓低電價時充電，尖峰（紅）9.39 元/度時放電 — 這才是這個案子的錢從哪來。"
            />
            <ResponsiveContainer width="100%" height={300}>
              <ComposedChart
                data={day}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="socG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22d3a5" stopOpacity={0.25} />
                    <stop
                      offset="100%"
                      stopColor="#22d3a5"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#1e293b" vertical={false} />
                <XAxis dataKey="t" {...chartAxis} interval={11} />
                <YAxis
                  yAxisId="l"
                  domain={[2200, 3000]}
                  {...chartAxis}
                  width={52}
                />
                <YAxis
                  yAxisId="r"
                  orientation="right"
                  domain={[0, 100]}
                  {...chartAxis}
                  width={42}
                  unit="%"
                />
                <Tooltip {...chartTooltip} />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                <ReferenceArea
                  yAxisId="l"
                  x1="00:15"
                  x2="09:00"
                  fill={PERIOD_COLOR.off}
                  fillOpacity={0.07}
                />
                <ReferenceArea
                  yAxisId="l"
                  x1="09:00"
                  x2="16:00"
                  fill={PERIOD_COLOR.mid}
                  fillOpacity={0.07}
                />
                <ReferenceArea
                  yAxisId="l"
                  x1="16:00"
                  x2="22:00"
                  fill={PERIOD_COLOR.peak}
                  fillOpacity={0.11}
                />
                <ReferenceArea
                  yAxisId="l"
                  x1="22:00"
                  x2="24:00"
                  fill={PERIOD_COLOR.mid}
                  fillOpacity={0.07}
                />
                <Line
                  isAnimationActive={false}
                  yAxisId="l"
                  type="stepAfter"
                  dataKey="load"
                  name="原始負載 kW"
                  stroke="#64748b"
                  strokeWidth={1.5}
                  strokeDasharray="4 3"
                  dot={false}
                />
                <Line
                  isAnimationActive={false}
                  yAxisId="l"
                  type="stepAfter"
                  dataKey="net"
                  name="併網淨負載 kW"
                  stroke="#22d3a5"
                  strokeWidth={2}
                  dot={false}
                />
                <Area
                  isAnimationActive={false}
                  yAxisId="r"
                  type="monotone"
                  dataKey="soc"
                  name="電池 SOC %"
                  stroke="#38bdf8"
                  strokeWidth={1.5}
                  fill="url(#socG)"
                />
                <ReferenceLine
                  yAxisId="l"
                  y={sys.contractKw}
                  stroke="#f43f5e"
                  strokeDasharray="4 4"
                  label={{
                    value: `契約 ${n(sys.contractKw)} kW`,
                    fill: "#f43f5e",
                    fontSize: 10,
                    position: "insideTopRight",
                  }}
                />
              </ComposedChart>
            </ResponsiveContainer>
            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-ink-700 pt-3 sm:grid-cols-4">
              <div>
                <div className="text-[10px] text-ink-400">年充電量</div>
                <div className="font-mono text-sm text-slate-100">
                  {n(sys.chargedMwh)} MWh
                </div>
              </div>
              <div>
                <div className="text-[10px] text-ink-400">年放電量</div>
                <div className="font-mono text-sm text-slate-100">
                  {n(sys.dischargedMwh)} MWh
                </div>
              </div>
              <div>
                <div className="text-[10px] text-ink-400">年循環次數</div>
                <div className="font-mono text-sm text-slate-100">
                  {n(sys.cyclesPerYear)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-ink-400">實現平均價差</div>
                <div className="font-mono text-sm text-volt-500">
                  {(sys.annualSaving / (sys.dischargedMwh * 1000)).toFixed(2)}{" "}
                  元/度
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <CardTitle
              title={`${inputs.lifeYears} 年現金流與回收軌跡`}
              sub={`柱狀為當年淨現金流，折線為累計。第 ${inputs.augmentationYear} 年有一次電池更換支出。`}
            />
            <ResponsiveContainer width="100%" height={260}>
              <ComposedChart
                data={cumChart}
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
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                <ReferenceLine y={0} stroke="#475569" />
                <Bar
                  isAnimationActive={false}
                  dataKey="當年淨額"
                  radius={[2, 2, 0, 0]}
                >
                  {cumChart.map((r, i) => (
                    <Cell
                      key={i}
                      fill={r.當年淨額 >= 0 ? "#1e5f4f" : "#7f1d3a"}
                    />
                  ))}
                </Bar>
                <Line
                  isAnimationActive={false}
                  type="monotone"
                  dataKey="累計淨現金流"
                  stroke="#22d3a5"
                  strokeWidth={2.5}
                  dot={{ r: 2 }}
                />
                {fin.paybackYears !== null && (
                  <ReferenceLine
                    x={Math.round(fin.paybackYears)}
                    stroke="#f59e0b"
                    strokeDasharray="4 4"
                    label={{
                      value: `回收 ${fin.paybackYears.toFixed(1)} 年`,
                      fill: "#f59e0b",
                      fontSize: 10,
                      position: "top",
                    }}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </Card>
        </div>
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle
            title="容量／效益前緣曲線"
            sub="橫軸資本支出，縱軸年節省，泡泡大小為電池容量，顏色為 IRR。曲線凸起處即為 CP 值最佳點。"
          />
          <ResponsiveContainer width="100%" height={280}>
            <ScatterChart margin={{ top: 8, right: 12, left: 8, bottom: 4 }}>
              <CartesianGrid stroke="#1e293b" />
              <XAxis
                type="number"
                dataKey="capex"
                name="資本支出"
                unit=" 百萬"
                {...chartAxis}
              />
              <YAxis
                type="number"
                dataKey="saving"
                name="年節省"
                {...chartAxis}
                width={64}
                tickFormatter={(v) => `${(Number(v) / 1e6).toFixed(1)}M`}
              />
              <ZAxis type="number" dataKey="z" range={[60, 420]} />
              <Tooltip
                {...chartTooltip}
                cursor={{ strokeDasharray: "3 3" }}
                formatter={(v, k) =>
                  k === "年節省"
                    ? [nt(num(v)), String(k)]
                    : k === "資本支出"
                      ? [`${num(v).toFixed(1)} 百萬`, String(k)]
                      : [String(v), String(k)]
                }
              />
              <Scatter isAnimationActive={false} data={frontier}>
                {frontier.map((f, i) => (
                  <Cell
                    key={i}
                    fill={
                      f.irr >= 6
                        ? "#22d3a5"
                        : f.irr >= 3
                          ? "#f59e0b"
                          : "#f43f5e"
                    }
                    fillOpacity={0.75}
                  />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
          <p className="mt-2 text-[11px] leading-relaxed text-ink-400">
            邊際報酬遞減非常明顯：容量加大後多出來的電量只能拿去做價差較小的非夏月半尖峰套利，
            同時還得買更多契約容量來支撐充電。這是資料本身告訴我們的，不是猜的。
          </p>
        </Card>

        <Card>
          <CardTitle
            title="情境敏感度：IRR 對電池單價與補助的反應"
            sub="電池單價是決定這個案子成敗的單一最大變數。"
          />
          <Table
            head={[
              "情境",
              "電池單價",
              "補助",
              "淨投資",
              "回收年限",
              "IRR",
              "NPV",
            ]}
          >
            {A.scenarios.map((s) => (
              <tr
                key={s.label}
                className="border-b border-ink-800/70 last:border-0"
              >
                <Td align="left" mono={false} className="text-slate-100">
                  {s.label}
                </Td>
                <Td>{n(s.capexPerKwh)}</Td>
                <Td>{s.subsidy > 0 ? pct(s.subsidy * 100, 0) : "—"}</Td>
                <Td>{ntShort(s.capex)}</Td>
                <Td>{s.payback} 年</Td>
                <Td
                  className={`font-semibold ${(s.irr ?? 0) >= 10 ? "text-volt-500" : (s.irr ?? 0) >= 5 ? "text-amber-peak" : "text-rose-peak"}`}
                >
                  {s.irr}%
                </Td>
                <Td className={s.npv >= 0 ? "text-volt-500" : "text-rose-peak"}>
                  {ntShort(s.npv)}
                </Td>
              </tr>
            ))}
          </Table>
          <div className="mt-4 rounded-lg border border-rose-peak/25 bg-rose-peak/[0.05] p-3.5 text-[11px] leading-relaxed text-ink-300">
            <span className="font-semibold text-rose-peak">誠實揭露　</span>
            本模型
            <span className="font-semibold text-slate-100">
              完全不納入台電電力交易平台（dReg／E-dReg）收益
            </span>
            。調頻備轉市場已飽和，結清價連續 700 天以上為
            NT$0/MWh。任何把輔助服務收益寫進 IRR
            的儲能提案，都應要求對方出示近期實際結算單據。此處所有 IRR
            均來自可用台電帳單驗證的電費節省。
          </div>
        </Card>
      </div>

      <Card>
        <CardTitle
          title="完整現金流明細"
          sub={`含電池衰減 ${pct(inputs.degradation * 100, 2)}／年、O&M ${pct(inputs.omPct * 100, 1)} 資本支出／年、電價年漲 ${pct(inputs.escalation * 100, 1)}。`}
        />
        <Table
          head={[
            "年度",
            "電費節省",
            "O&M 支出",
            "電池更換",
            "當年淨額",
            "累計淨額",
            "折現值",
          ]}
        >
          <tr className="border-b border-ink-800/70">
            <Td align="left" className="text-slate-100">
              0（建置）
            </Td>
            <Td className="text-ink-600">—</Td>
            <Td className="text-ink-600">—</Td>
            <Td className="text-ink-600">—</Td>
            <Td className="text-rose-peak">{nt(-fin.netCapex)}</Td>
            <Td className="text-rose-peak">{nt(-fin.netCapex)}</Td>
            <Td className="text-rose-peak">{nt(-fin.netCapex)}</Td>
          </tr>
          {fin.rows.map((r) => (
            <tr
              key={r.year}
              className="border-b border-ink-800/70 last:border-0"
            >
              <Td align="left" className="text-slate-100">
                {r.year}
              </Td>
              <Td className="text-volt-500">{nt(r.saving)}</Td>
              <Td className="text-ink-400">{nt(r.om)}</Td>
              <Td
                className={
                  r.augmentation < 0 ? "text-rose-peak" : "text-ink-600"
                }
              >
                {r.augmentation < 0 ? nt(r.augmentation) : "—"}
              </Td>
              <Td className={r.net >= 0 ? "text-slate-100" : "text-rose-peak"}>
                {nt(r.net)}
              </Td>
              <Td
                className={
                  r.cumulative >= 0
                    ? "font-semibold text-volt-500"
                    : "text-rose-peak"
                }
              >
                {nt(r.cumulative)}
              </Td>
              <Td className="text-ink-400">{nt(r.discounted)}</Td>
            </tr>
          ))}
        </Table>
        <div className="mt-4 grid gap-4 border-t border-ink-700 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            label="總投資"
            value={ntShort(fin.netCapex)}
            sub={`毛額 ${ntShort(fin.grossCapex)}`}
          />
          <Stat
            label={`${inputs.lifeYears} 年淨效益`}
            value={ntShort(fin.lifetimeNet)}
            tone="good"
          />
          <Stat
            label="NPV"
            value={ntShort(fin.npv)}
            tone={fin.npv >= 0 ? "good" : "bad"}
            sub={`折現率 ${pct(inputs.discountRate * 100, 1)}`}
          />
          <Stat
            label="IRR"
            value={fin.irr === null ? "N/A" : pct(fin.irr * 100)}
            tone={fin.irr !== null && fin.irr > 0.08 ? "good" : "warn"}
          />
        </div>
      </Card>
    </>
  );
}
