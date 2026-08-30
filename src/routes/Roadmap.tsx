import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { A } from "../lib/data";
import { nt, ntShort, pct } from "../lib/format";
import {
  Badge,
  Card,
  CardTitle,
  MoneyCallout,
  PageHeader,
  Table,
  Td,
} from "../components/ui";
import {
  chartAxis,
  chartTooltip,
  labelShort,
  moneyFmtAs,
} from "../components/chart";

const UPLIFT_LOW = 0.08;
const UPLIFT_HIGH = 0.15;

const PHASES = [
  {
    phase: "Phase 1",
    name: "規則式調度（本期交付）",
    status: "已完成模擬驗證",
    tone: "good" as const,
    desc: "固定時段策略：離峰時段在契約餘裕內全功率充電，尖峰時段全功率放電。邏輯簡單、可解釋、不需要求解器，可在地端 4 vCPU 機器上執行。",
    items: [
      "分時電價驅動的充放電視窗",
      "契約容量餘裕約束的充電功率限制",
      "SOC 上下限與 DoD 保護",
      "尖峰預留：確保尖峰時段前 SOC 已充飽",
    ],
    value: A.recommended.annualSaving,
  },
  {
    phase: "Phase 2",
    name: "智能即時調度 Intelligent Dispatch",
    status: "保留範圍",
    tone: "accent" as const,
    desc: "以混合整數線性規劃（MILP）滾動求解未來 48 小時的最佳充放電政策，把負載預測、預測不確定性、電池衰減的邊際成本、以及即時需量狀態全部納入同一個目標函數。",
    items: [
      "48 小時滾動視野 MILP 求解，每 15 分鐘重解",
      "以預測分位數建構情境集合，做強健最佳化",
      "電池循環壽命損耗折算為邊際成本納入目標函數",
      "月度需量峰值作為全月耦合約束（而非逐日獨立決策）",
      "多目標權衡：電費最小化 vs 電池壽命 vs 超約風險",
    ],
    value: null,
  },
];

const COMPARE = [
  {
    dim: "決策視野",
    p1: "單日固定視窗",
    p2: "48 小時滾動，跨日耦合",
    why: "跨日視野能把週五晚上的便宜電留到週一尖峰用",
  },
  {
    dim: "月度需量峰值",
    p1: "逐日獨立，被動避免",
    p2: "全月耦合約束，主動守住",
    why: "基本電費由整月單一最高值決定，逐日決策必然次佳",
  },
  {
    dim: "預測不確定性",
    p1: "使用點預測",
    p2: "使用分位數區間，強健最佳化",
    why: "避免因單點預測失準而在月底衝出新高峰",
  },
  {
    dim: "電池衰減",
    p1: "固定年衰減率，事後折算",
    p2: "循環深度即時折算為邊際成本",
    why: "避免為了賺 2 元價差而耗掉 3 元的電池壽命",
  },
  {
    dim: "電價變動",
    p1: "靜態費率表",
    p2: "支援即時電價／需量反應訊號",
    why: "為未來電力市場自由化預留",
  },
  {
    dim: "運算需求",
    p1: "< 1 秒，純算術",
    p2: "5–30 秒，需 MILP 求解器",
    why: "仍可在地端 CPU 執行，不需 GPU",
  },
];

export default function Roadmap() {
  const p1 = A.recommended.annualSaving;
  const upliftLow = p1 * UPLIFT_LOW;
  const upliftHigh = p1 * UPLIFT_HIGH;

  const chart = [
    { name: "現況\n（契約 3,150 kW）", value: 0, tone: "#334155" },
    {
      name: "Phase 0\n契約最佳化",
      value: A.baseline.basic - A.optimal.total,
      tone: "#22d3a5",
    },
    {
      name: "Phase 1\n+ 規則式 BESS",
      value: A.baseline.total - A.recommended.annualBill,
      tone: "#38bdf8",
    },
    {
      name: "Phase 2\n+ 智能調度（估）",
      value: A.baseline.total - A.recommended.annualBill + upliftHigh,
      tone: "#a78bfa",
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Phase 2 · Reserved Scope"
        title="智能即時調度 Intelligent Dispatch"
        desc="本期交付的是規則式調度 — 邏輯固定、可解釋、能在任何地端機器上跑。Phase 2 將以最佳化求解器取代規則，在同一套硬體上再榨出額外效益。這一頁說明兩者的差異、預估的增量價值，以及為什麼要把它排在第二期。"
        right={<Badge tone="violet">保留範圍，未納入本期 IRR</Badge>}
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <MoneyCallout
          label="Phase 1 規則式調度（已驗證）"
          amount={nt(p1)}
          note={`以實際 35,040 筆負載資料逐區間模擬得出，已納入本期 IRR ${A.recommended.irr}%。`}
        />
        <MoneyCallout
          label="Phase 2 預估增量效益"
          amount={`${ntShort(upliftLow)} ~ ${ntShort(upliftHigh)}`}
          tone="accent"
          note={`相當於 Phase 1 的 ${pct(UPLIFT_LOW * 100, 0)}–${pct(UPLIFT_HIGH * 100, 0)}。純軟體升級，不需追加硬體投資。`}
        />
        <MoneyCallout
          label="Phase 2 邊際 IRR"
          amount="極高"
          tone="warn"
          note="硬體已在 Phase 1 沉沒，Phase 2 僅需軟體開發成本，增量效益幾乎全部落到淨利。"
        />
      </div>

      <Card className="mb-6">
        <CardTitle
          title="分期效益疊加"
          sub="每一階段都建立在前一階段之上。Phase 0 完全不需要硬體，Phase 2 完全不需要追加硬體。"
        />
        <ResponsiveContainer width="100%" height={280}>
          <BarChart
            data={chart}
            margin={{ top: 28, right: 12, left: 8, bottom: 24 }}
          >
            <CartesianGrid stroke="#1e293b" vertical={false} />
            <XAxis
              dataKey="name"
              {...chartAxis}
              interval={0}
              tick={{ fill: "#94a3b8", fontSize: 10 }}
              height={44}
            />
            <YAxis
              {...chartAxis}
              width={72}
              tickFormatter={(v) => `${(Number(v) / 1e6).toFixed(1)}M`}
            />
            <Tooltip {...chartTooltip} formatter={moneyFmtAs("年度節省")} />
            <Bar
              isAnimationActive={false}
              dataKey="value"
              radius={[4, 4, 0, 0]}
            >
              {chart.map((c, i) => (
                <Cell key={i} fill={c.tone} />
              ))}
              <LabelList
                dataKey="value"
                position="top"
                formatter={labelShort}
                style={{
                  fill: "#e2e8f0",
                  fontSize: 11,
                  fontFamily: "var(--font-mono)",
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        {PHASES.map((p) => (
          <Card
            key={p.phase}
            className={p.phase === "Phase 2" ? "border-violet-off/30" : ""}
          >
            <CardTitle
              title={`${p.phase} — ${p.name}`}
              sub={p.desc}
              right={<Badge tone={p.tone}>{p.status}</Badge>}
            />
            <div className="space-y-2">
              {p.items.map((i) => (
                <div
                  key={i}
                  className="flex items-start gap-2.5 rounded-lg border border-ink-700 bg-ink-850 p-2.5"
                >
                  <span className="mt-0.5 text-[10px] text-volt-500">▸</span>
                  <span className="text-[12px] leading-relaxed text-slate-200">
                    {i}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t border-ink-700 pt-3">
              <div className="text-[10px] text-ink-400">年度效益</div>
              <div className="mt-0.5 font-mono text-lg font-semibold text-slate-100">
                {p.value !== null
                  ? nt(p.value)
                  : `+ ${ntShort(upliftLow)} ~ ${ntShort(upliftHigh)}（估）`}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mb-6">
        <CardTitle
          title="規則式 vs 最佳化：差在哪裡"
          sub="不是「更聰明」這種形容詞 — 每一項差異都對應一個具體的、目前拿不到的錢。"
        />
        <Table
          head={[
            "決策維度",
            "Phase 1 規則式",
            "Phase 2 最佳化",
            "為什麼有價值",
          ]}
        >
          {COMPARE.map((c) => (
            <tr
              key={c.dim}
              className="border-b border-ink-800/70 last:border-0"
            >
              <Td
                align="left"
                mono={false}
                className="font-medium text-slate-100"
              >
                {c.dim}
              </Td>
              <Td align="left" mono={false} className="text-ink-400">
                {c.p1}
              </Td>
              <Td align="left" mono={false} className="text-sky-mid">
                {c.p2}
              </Td>
              <Td align="left" mono={false} className="text-ink-300">
                {c.why}
              </Td>
            </tr>
          ))}
        </Table>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle
            title="為什麼不現在就做"
            sub="這是刻意的排序，不是能力不足。"
          />
          <div className="space-y-3">
            {[
              {
                t: "先拿沒有風險的錢",
                d: `契約容量最佳化年省 ${nt(A.baseline.basic - A.optimal.total)}，零資本支出、零技術風險，應該在第一週就落袋。先做 MILP 是本末倒置。`,
              },
              {
                t: "最佳化的價值上限由物理決定",
                d: `此客戶負載率 ${pct(A.meta.loadFactor)}，充電功率被契約容量箝制。再聰明的求解器也無法突破這個物理上限 — 規則式已經吃掉大部分可得效益。`,
              },
              {
                t: "先驗證預測，再談最佳化",
                d: "MILP 的解只跟輸入的預測一樣好。必須先用真實運轉資料證明 48 小時預測準確率能穩定維持在 99% 以上，最佳化才有意義。",
              },
              {
                t: "地端維運複雜度",
                d: "MILP 求解器在地端環境的授權、效能與失效退場機制都需要額外設計。第一期先讓客戶用穩、看到帳單真的變少，才是正確順序。",
              },
            ].map((r) => (
              <div
                key={r.t}
                className="rounded-lg border border-ink-700 bg-ink-850 p-3.5"
              >
                <div className="text-[13px] font-medium text-slate-100">
                  {r.t}
                </div>
                <div className="mt-1.5 text-[11px] leading-relaxed text-ink-400">
                  {r.d}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardTitle
            title="Phase 2 進入條件"
            sub="達到以下條件才啟動，避免過早投入。"
          />
          <div className="space-y-2.5">
            {[
              { c: "Phase 1 已上線並連續運轉 6 個月", done: false },
              { c: "實際帳單節省與模擬值誤差 < 5%", done: false },
              { c: "48 小時預測準確率於真實運轉中維持 > 99%", done: true },
              { c: "現場電表即時資料通道（< 5 秒延遲）已建置", done: false },
              { c: "BESS 具備 SCADA 遠端調度介面與安全連鎖", done: false },
              { c: "客戶同意將調度決策權交由系統自動執行", done: false },
            ].map((r) => (
              <div
                key={r.c}
                className="flex items-start gap-3 rounded-lg border border-ink-700 bg-ink-850 p-3"
              >
                <span
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded text-[10px] ${
                    r.done
                      ? "bg-volt-500/15 text-volt-500"
                      : "bg-ink-700 text-ink-400"
                  }`}
                >
                  {r.done ? "✓" : "○"}
                </span>
                <span
                  className={`text-[12px] leading-relaxed ${r.done ? "text-slate-200" : "text-ink-400"}`}
                >
                  {r.c}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-lg border border-violet-off/25 bg-violet-off/[0.05] p-3.5 text-[11px] leading-relaxed text-ink-300">
            <span className="font-semibold text-violet-off">
              同期一併評估　
            </span>
            太陽光電發電預測與 PV+BESS
            共同最佳化、需量反應（DR）方案投標自動化、 以及碳排係數換算與 ESG
            報告 —— 三者都建立在同一個最佳化核心之上，可共用開發成本。
            台電電力交易平台（dReg／E-dReg）則需等到結清價格恢復正值才具經濟意義。
          </div>
        </Card>
      </div>
    </>
  );
}
