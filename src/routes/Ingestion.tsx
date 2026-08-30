import { useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { A } from "../lib/data";
import { kwh, n, nt, pct } from "../lib/format";
import {
  Badge,
  Card,
  CardTitle,
  PageHeader,
  Stat,
  Table,
  Td,
} from "../components/ui";
import { chartAxis, chartTooltip } from "../components/chart";

const SOURCES = [
  {
    name: "台電電子帳單 / 用電資訊網",
    latency: "T+1 日",
    granularity: "15 分鐘",
    effort: "低 — 僅需台電帳號授權",
    use: "契約容量診斷、月結對帳",
    status: "已接通",
    tone: "good" as const,
  },
  {
    name: "AMI 智慧電表 (台電 API)",
    latency: "T+1 小時",
    granularity: "15 分鐘",
    effort: "中 — 需申請資料授權",
    use: "日內趨勢追蹤、次日預測更新",
    status: "申請中",
    tone: "warn" as const,
  },
  {
    name: "現場電表 Modbus / IEC 61850",
    latency: "< 5 秒",
    granularity: "1 秒 ~ 1 分鐘",
    effort: "高 — 需現場佈線與閘道器",
    use: "即時超約告警、BESS 即時調度",
    status: "建置需求",
    tone: "accent" as const,
  },
];

const QC = [
  {
    check: "區間完整性",
    detail: `${n(A.meta.intervals)} / 35,040 筆，無缺漏區間`,
    ok: true,
  },
  {
    check: "時間戳連續性",
    detail: "無重複、無跳號，皆為 15 分鐘等距",
    ok: true,
  },
  {
    check: "數值合理性",
    detail: "10 筆低於 1,000 kW（2025/11/27 01:00–02:30 停電事件）",
    ok: false,
  },
  {
    check: "跨日界處理",
    detail: "24:00 正規化為次日 00:00，區間歸屬以起始時刻認定",
    ok: true,
  },
  {
    check: "季別判定",
    detail: "夏月採 5/16–10/15，跨月份按日數比例計算基本電價",
    ok: true,
  },
  {
    check: "離群值",
    detail: "最大 2,791 kW 落在 P99.99 內，非量測異常",
    ok: true,
  },
];

export default function Ingestion() {
  const [range, setRange] = useState<"all" | "90" | "30">("all");
  const daily = range === "all" ? A.daily : A.daily.slice(-Number(range));

  return (
    <>
      <PageHeader
        eyebrow="M1 · Data Acquisition"
        title="台電高壓用電資料擷取"
        desc="所有後續分析的地基。系統從台電高壓系統取得過去 365 天每 15 分鐘的用電數據，經過品質檢核與正規化後，才進入契約容量、電價與預測模組。"
        right={<Badge tone="good">{A.meta.rateVersion}</Badge>}
      />

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <Stat
          label="擷取區間"
          value={`${n(A.meta.intervals)} 筆`}
          sub="365 天 × 96 個 15 分鐘區間"
        />
        <Stat
          label="資料起訖"
          value="365 天"
          sub={`${A.meta.from.slice(0, 10)} ~ ${A.meta.to.slice(0, 10)}`}
        />
        <Stat label="年用電量" value={kwh(A.meta.annualKwh)} tone="accent" />
        <Stat
          label="資料完整率"
          value={pct(100, 1)}
          sub="零缺漏，零重複"
          tone="good"
        />
        <Stat
          label="標記異常"
          value="10 筆"
          sub="2025/11/27 停電，已排除於統計"
          tone="warn"
        />
      </div>

      <Card className="mb-6">
        <CardTitle
          title="全年每日負載概況"
          sub="每日最高／平均／最低 15 分鐘需量。紅線為現行契約容量 3,150 kW，綠線為建議契約容量。"
          right={
            <div className="flex gap-1 rounded-lg border border-ink-700 bg-ink-850 p-0.5">
              {(
                [
                  ["all", "全年"],
                  ["90", "近 90 天"],
                  ["30", "近 30 天"],
                ] as const
              ).map(([k, l]) => (
                <button
                  key={k}
                  onClick={() => setRange(k)}
                  className={`rounded-md px-2.5 py-1 text-[11px] transition-colors ${
                    range === k
                      ? "bg-volt-500 font-medium text-ink-950"
                      : "text-ink-300 hover:text-white"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          }
        />
        <ResponsiveContainer width="100%" height={300}>
          <LineChart
            data={daily}
            margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
          >
            <CartesianGrid stroke="#1e293b" vertical={false} />
            <XAxis
              dataKey="d"
              {...chartAxis}
              minTickGap={48}
              tickFormatter={(v) => String(v).slice(5)}
            />
            <YAxis domain={[0, 3300]} {...chartAxis} width={52} />
            <Tooltip {...chartTooltip} />
            <Line
              isAnimationActive={false}
              type="monotone"
              dataKey="max"
              name="日最高 kW"
              stroke="#f43f5e"
              strokeWidth={1.5}
              dot={false}
            />
            <Line
              isAnimationActive={false}
              type="monotone"
              dataKey="avg"
              name="日平均 kW"
              stroke="#22d3a5"
              strokeWidth={1.5}
              dot={false}
            />
            <Line
              isAnimationActive={false}
              type="monotone"
              dataKey="min"
              name="日最低 kW"
              stroke="#38bdf8"
              strokeWidth={1}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
        <p className="mt-3 text-[11px] leading-relaxed text-ink-400">
          三條線幾乎重疊 — 這就是負載率 {pct(A.meta.loadFactor)} 的視覺意義。11
          月底那個掉到 0
          的凹陷是一次真實停電事件，系統已自動標記並排除於需量統計外。
        </p>
      </Card>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle
            title="資料來源與延遲矩陣"
            sub="不同功能對資料新鮮度的要求不同 — 即時告警與即時調度必須走現場電表。"
          />
          <div className="space-y-3">
            {SOURCES.map((s) => (
              <div
                key={s.name}
                className="rounded-lg border border-ink-700 bg-ink-850 p-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="text-[13px] font-medium text-slate-100">
                    {s.name}
                  </div>
                  <Badge tone={s.tone}>{s.status}</Badge>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
                  <div className="text-ink-400">
                    延遲　
                    <span className="font-mono text-slate-200">
                      {s.latency}
                    </span>
                  </div>
                  <div className="text-ink-400">
                    粒度　
                    <span className="font-mono text-slate-200">
                      {s.granularity}
                    </span>
                  </div>
                  <div className="col-span-2 text-ink-400">
                    導入成本　<span className="text-slate-200">{s.effort}</span>
                  </div>
                  <div className="col-span-2 text-ink-400">
                    支撐功能　<span className="text-slate-200">{s.use}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardTitle
            title="資料品質檢核"
            sub="每次擷取自動執行；任一項不通過即中止下游計算並告警。"
          />
          <div className="space-y-2.5">
            {QC.map((q) => (
              <div
                key={q.check}
                className="flex items-start gap-3 rounded-lg border border-ink-700 bg-ink-850 p-3"
              >
                <span
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] ${
                    q.ok
                      ? "bg-volt-500/15 text-volt-500"
                      : "bg-amber-peak/15 text-amber-peak"
                  }`}
                >
                  {q.ok ? "✓" : "!"}
                </span>
                <div>
                  <div className="text-[13px] font-medium text-slate-100">
                    {q.check}
                  </div>
                  <div className="mt-0.5 text-[11px] leading-relaxed text-ink-400">
                    {q.detail}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <CardTitle
          title="全年前 15 大需量事件"
          sub="這些就是決定基本電費的少數區間。整年只要處理掉最上面幾筆，契約容量就能下修。"
        />
        <Table
          head={[
            "時間",
            "需量 kW",
            "時段",
            "季別",
            `較建議契約 ${n(A.optimal.c)} kW 超出`,
          ]}
        >
          {A.topPeaks.slice(0, 15).map((p, i) => (
            <tr key={p.at} className="border-b border-ink-800/70 last:border-0">
              <Td align="left">
                <span className="mr-2 text-ink-600">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {p.at.slice(0, 16)}
              </Td>
              <Td className="font-semibold text-slate-100">{n(p.kw)}</Td>
              <Td>
                <Badge
                  tone={
                    p.period === "peak"
                      ? "bad"
                      : p.period === "mid"
                        ? "warn"
                        : "violet"
                  }
                >
                  {
                    {
                      peak: "尖峰",
                      mid: "半尖峰",
                      sat: "週六半尖峰",
                      off: "離峰",
                    }[p.period]
                  }
                </Badge>
              </Td>
              <Td>{p.season === "S" ? "夏月" : "非夏月"}</Td>
              <Td className={p.overOpt > 0 ? "text-rose-peak" : "text-ink-400"}>
                {p.overOpt > 0 ? `+${n(p.overOpt)}` : "—"}
              </Td>
            </tr>
          ))}
        </Table>
        <p className="mt-4 border-t border-ink-700 pt-3 text-[11px] leading-relaxed text-ink-400">
          注意最高需量 {n(A.meta.peakKw)} kW 發生在 {A.meta.peakAt.slice(0, 16)}
          ，距離契約容量 {n(A.meta.contractKw)} kW 還有{" "}
          {n(A.meta.contractKw - A.meta.peakKw)} kW 的空間。這{" "}
          {n(A.meta.contractKw - A.meta.peakKw)} kW 每年價值{" "}
          <span className="font-mono font-semibold text-volt-500">
            {nt(
              (A.meta.contractKw - A.meta.peakKw) *
                (A.rates.basic.regular.S * 5 + A.rates.basic.regular.N * 7),
            )}
          </span>
          。
        </p>
      </Card>
    </>
  );
}
