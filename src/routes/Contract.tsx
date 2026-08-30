import { useMemo, useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { A } from "../lib/data";
import { kwh, n, nt, ntShort, pct } from "../lib/format";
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
import { chartAxis, chartTooltip, moneyFmt } from "../components/chart";

const CURRENT = A.meta.contractKw;

export default function Contract() {
  const [c, setC] = useState(A.optimal.c);

  const row = useMemo(
    () =>
      A.sweep.reduce((best, r) =>
        Math.abs(r.c - c) < Math.abs(best.c - c) ? r : best,
      ),
    [c],
  );
  const currentRow = A.sweep.find((r) => r.c === CURRENT)!;
  const saving = currentRow.total - row.total;

  const chart = A.sweep.map((r) => ({
    c: r.c,
    基本電費: r.basic,
    超約罰款: r.penalty,
    合計: r.total,
  }));

  const scenarios = [
    {
      key: "current",
      name: "現況",
      c: CURRENT,
      total: currentRow.total,
      breaches: 0,
      risk: "無風險，但每年多繳",
      tone: "slate" as const,
      note: `最高需量僅 ${n(A.meta.peakKw)} kW，閒置 ${n(CURRENT - A.meta.peakKw)} kW`,
    },
    {
      key: "safe",
      name: "保守方案",
      c: A.safe.c,
      total: A.safe.total,
      breaches: A.safe.breaches,
      risk: "全年零超約，不需任何軟硬體配合",
      tone: "good" as const,
      note: "可立即向台電申請，最低風險",
    },
    {
      key: "opt",
      name: "最佳方案",
      c: A.optimal.c,
      total: A.optimal.total,
      breaches: A.optimal.breaches,
      risk: `全年 ${n(A.optimal.breaches)} 個區間超約（1.4% 時間），最大超 ${n(A.optimal.maxOverKw)} kW`,
      tone: "accent" as const,
      note: "已計入超約罰款後仍為總成本最低點",
    },
    {
      key: "limit",
      name: "極限方案",
      c: 2600,
      total: A.curtail.find((x) => x.c === 2600)!.total,
      breaches: A.sweep.find((r) => r.c === 2600)!.breaches,
      risk: "必須搭配 M3 預測卸載或 BESS 才可行",
      tone: "warn" as const,
      note: `需卸載 ${kwh(A.curtail.find((x) => x.c === 2600)!.curtailKwh)}／年（僅佔年用電 ${pct(A.curtail.find((x) => x.c === 2600)!.curtailPctOfLoad, 2)}）`,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="M1 · Contract Capacity"
        title="契約容量最佳化"
        desc="台電基本電費 = 契約容量 × 單價，與實際用多少度無關。買多了是純浪費；買少了則超過部分按 2 倍（10% 以內）、3 倍（超過 10% 部分）計罰。系統掃描每一個可能的契約容量，計算含罰則的年度總成本，找出真正的最低點。"
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <MoneyCallout
          label="保守方案年省（零風險、零資本支出）"
          amount={nt(currentRow.total - A.safe.total)}
          note={`契約 ${n(CURRENT)} → ${n(A.safe.c)} kW，全年一次都不會超約。`}
        />
        <MoneyCallout
          label="最佳方案年省（總成本最低點）"
          amount={nt(currentRow.total - A.optimal.total)}
          tone="accent"
          note={`契約 ${n(CURRENT)} → ${n(A.optimal.c)} kW，已扣除 ${nt(A.optimal.penalty)} 的預期超約罰款。`}
        />
        <MoneyCallout
          label="15 年累計（最佳方案，未計電價調漲）"
          amount={ntShort((currentRow.total - A.optimal.total) * 15)}
          tone="warn"
          note="一份台電契約變更申請書就能拿到，不需要任何硬體投資。"
        />
      </div>

      <Card className="mb-6">
        <CardTitle
          title="契約容量掃描：年度基本電費 + 超約罰款"
          sub="向左走省基本電費，但超約罰款開始爬升。兩條曲線相加的最低點就是最佳契約容量。"
        />
        <ResponsiveContainer width="100%" height={320}>
          <ComposedChart
            data={chart}
            margin={{ top: 8, right: 12, left: 8, bottom: 0 }}
          >
            <CartesianGrid stroke="#1e293b" vertical={false} />
            <XAxis dataKey="c" {...chartAxis} unit=" kW" minTickGap={30} />
            <YAxis
              {...chartAxis}
              width={72}
              tickFormatter={(v) => `${(Number(v) / 1e6).toFixed(1)}M`}
            />
            <Tooltip
              {...chartTooltip}
              formatter={moneyFmt}
              labelFormatter={(v) => `契約容量 ${n(Number(v))} kW`}
            />
            <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
            <Bar
              isAnimationActive={false}
              dataKey="基本電費"
              stackId="a"
              fill="#334155"
            />
            <Bar
              isAnimationActive={false}
              dataKey="超約罰款"
              stackId="a"
              fill="#f43f5e"
            />
            <Line
              isAnimationActive={false}
              type="monotone"
              dataKey="合計"
              stroke="#22d3a5"
              strokeWidth={2.5}
              dot={false}
            />
            <ReferenceLine
              x={A.optimal.c}
              stroke="#22d3a5"
              strokeDasharray="4 4"
              label={{
                value: `最佳 ${A.optimal.c}`,
                fill: "#22d3a5",
                fontSize: 10,
                position: "top",
              }}
            />
            <ReferenceLine
              x={CURRENT}
              stroke="#f43f5e"
              strokeDasharray="4 4"
              label={{
                value: `現行 ${CURRENT}`,
                fill: "#f43f5e",
                fontSize: 10,
                position: "top",
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </Card>

      <div className="mb-6 grid gap-4 lg:grid-cols-[340px_1fr]">
        <Card>
          <CardTitle
            title="互動試算"
            sub="拖曳選擇契約容量，即時看到年度成本與超約風險。"
          />
          <Slider
            label="契約容量"
            value={c}
            min={A.sweep[0].c}
            max={A.sweep[A.sweep.length - 1].c}
            step={25}
            onChange={setC}
            display={`${n(c)} kW`}
          />
          <div className="mt-5 space-y-3">
            <div className="rounded-lg border border-ink-700 bg-ink-850 p-3.5">
              <div className="text-[11px] text-ink-400">
                年度基本電費 + 罰款
              </div>
              <div className="mt-1 font-mono text-xl font-semibold text-slate-100">
                {nt(row.total)}
              </div>
              <div className="mt-1.5 text-[11px] text-ink-400">
                基本 {nt(row.basic)}　罰款{" "}
                <span className={row.penalty > 0 ? "text-rose-peak" : ""}>
                  {nt(row.penalty)}
                </span>
              </div>
            </div>
            <div
              className={`rounded-lg border p-3.5 ${saving > 0 ? "border-volt-500/30 bg-volt-500/[0.06]" : "border-rose-peak/30 bg-rose-peak/[0.06]"}`}
            >
              <div className="text-[11px] text-ink-300">相對現況年度效益</div>
              <div
                className={`mt-1 font-mono text-xl font-semibold ${saving > 0 ? "text-volt-500" : "text-rose-peak"}`}
              >
                {saving > 0 ? "+" : ""}
                {nt(saving)}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-ink-700 bg-ink-850 p-3">
                <div className="text-[10px] text-ink-400">超約區間數</div>
                <div className="mt-0.5 font-mono text-base text-slate-100">
                  {n(row.breaches)}
                </div>
                <div className="text-[10px] text-ink-400">
                  {pct((row.breaches / A.meta.intervals) * 100, 2)} 的時間
                </div>
              </div>
              <div className="rounded-lg border border-ink-700 bg-ink-850 p-3">
                <div className="text-[10px] text-ink-400">最大超出</div>
                <div className="mt-0.5 font-mono text-base text-slate-100">
                  {n(row.maxOverKw)} kW
                </div>
                <div className="text-[10px] text-ink-400">
                  需卸載 {kwh(row.curtailKwh)}
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <CardTitle
            title="四種方案並列比較"
            sub="風險與效益的權衡，讓客戶自己選。"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            {scenarios.map((s) => {
              const sav = currentRow.total - s.total;
              return (
                <div
                  key={s.key}
                  className={`rounded-lg border p-4 ${
                    s.key === "opt"
                      ? "border-volt-500/40 bg-volt-500/[0.05]"
                      : "border-ink-700 bg-ink-850"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-100">
                      {s.name}
                    </span>
                    <Badge tone={s.tone}>{n(s.c)} kW</Badge>
                  </div>
                  <div className="mt-3 font-mono text-lg font-semibold text-slate-100">
                    {nt(s.total)}
                    <span className="ml-1 text-[10px] font-normal text-ink-400">
                      ／年
                    </span>
                  </div>
                  {sav > 0 ? (
                    <div className="mt-1 font-mono text-sm font-semibold text-volt-500">
                      年省 {nt(sav)}
                    </div>
                  ) : (
                    <div className="mt-1 text-sm text-ink-400">基準</div>
                  )}
                  <div className="mt-3 border-t border-ink-700 pt-2.5 text-[11px] leading-relaxed text-ink-400">
                    {s.risk}
                  </div>
                  <div className="mt-1 text-[11px] leading-relaxed text-ink-600">
                    {s.note}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <Card className="mb-6">
        <CardTitle
          title="極限方案的可行性：需要卸載多少？"
          sub="要把契約壓到 2,700 kW 以下，就必須在少數幾個區間主動降載。這張表告訴你代價有多小。"
        />
        <Table
          head={[
            "契約容量",
            "年基本+罰款",
            "相對現況年省",
            "需介入區間數",
            "佔全年時間",
            "最大需卸載",
            "全年卸載電量",
            "佔年用電",
          ]}
        >
          {A.curtail.map((r) => {
            const sw = A.sweep.find((x) => x.c === r.c)!;
            return (
              <tr
                key={r.c}
                className="border-b border-ink-800/70 last:border-0"
              >
                <Td align="left" className="font-semibold text-slate-100">
                  {n(r.c)} kW
                </Td>
                <Td>{nt(r.total)}</Td>
                <Td className="font-semibold text-volt-500">
                  {nt(currentRow.total - r.total)}
                </Td>
                <Td>{n(r.breaches)}</Td>
                <Td
                  className={
                    sw.breaches / A.meta.intervals > 0.05
                      ? "text-amber-peak"
                      : ""
                  }
                >
                  {pct((r.breaches / A.meta.intervals) * 100, 2)}
                </Td>
                <Td>{r.maxOverKw > 0 ? `${n(r.maxOverKw)} kW` : "—"}</Td>
                <Td>{kwh(r.curtailKwh)}</Td>
                <Td className="text-ink-400">{pct(r.curtailPctOfLoad, 3)}</Td>
              </tr>
            );
          })}
        </Table>
        <div className="mt-4 rounded-lg border border-sky-mid/25 bg-sky-mid/[0.05] p-4 text-[12px] leading-relaxed text-ink-300">
          <span className="font-semibold text-sky-mid">關鍵洞察　</span>
          把契約壓到 2,600 kW 可再多省{" "}
          {nt(A.optimal.total - A.curtail.find((x) => x.c === 2600)!.total)}
          ／年，但需要在全年 17.8% 的時間介入降載 —
          對機房型客戶並不現實。相對地，
          <span className="font-semibold text-slate-100">
            2,700 kW 只需處理 {n(A.optimal.breaches)} 個區間（全年
            1.4%）、最大僅超 {n(A.optimal.maxOverKw)} kW
          </span>
          ，而一套 {A.recommended.powerKw} kW 的 BESS
          就能全數吸收。這就是軟體與硬體的分工點。
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle
            title="每月最高需量 vs 契約方案"
            sub="沒有任何一個月的最高需量接近 3,150 kW。"
          />
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart
              data={A.baseline.months}
              margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="month"
                {...chartAxis}
                tickFormatter={(v) => String(v).slice(2)}
              />
              <YAxis domain={[2200, 3250]} {...chartAxis} width={52} />
              <Tooltip {...chartTooltip} />
              <Bar
                isAnimationActive={false}
                dataKey="maxKw"
                name="當月最高需量 kW"
                fill="#334155"
                radius={[3, 3, 0, 0]}
              />
              <ReferenceLine
                y={CURRENT}
                stroke="#f43f5e"
                strokeDasharray="4 4"
                label={{
                  value: "現行 3,150",
                  fill: "#f43f5e",
                  fontSize: 10,
                  position: "insideTopLeft",
                }}
              />
              <ReferenceLine
                y={A.safe.c}
                stroke="#38bdf8"
                strokeDasharray="4 4"
                label={{
                  value: `保守 ${A.safe.c}`,
                  fill: "#38bdf8",
                  fontSize: 10,
                  position: "insideTopLeft",
                }}
              />
              <ReferenceLine
                y={A.optimal.c}
                stroke="#22d3a5"
                strokeDasharray="4 4"
                label={{
                  value: `最佳 ${A.optimal.c}`,
                  fill: "#22d3a5",
                  fontSize: 10,
                  position: "insideBottomLeft",
                }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <CardTitle
            title="台電超約罰則與基本電價"
            sub={`${A.meta.rateVersion}　高壓電力 經常契約`}
          />
          <div className="grid grid-cols-2 gap-3">
            <Stat
              label="夏月基本電價"
              value={`${A.rates.basic.regular.S}`}
              sub="元／瓩／月（5/16–10/15）"
            />
            <Stat
              label="非夏月基本電價"
              value={`${A.rates.basic.regular.N}`}
              sub="元／瓩／月（10/16–5/15）"
            />
          </div>
          <div className="mt-4 space-y-2.5">
            <div className="rounded-lg border border-ink-700 bg-ink-850 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-slate-100">
                  超約 10% 以內的部分
                </span>
                <Badge tone="warn">基本電價 × 2</Badge>
              </div>
            </div>
            <div className="rounded-lg border border-ink-700 bg-ink-850 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-slate-100">
                  超約超過 10% 的部分
                </span>
                <Badge tone="bad">基本電價 × 3</Badge>
              </div>
            </div>
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-ink-400">
            罰則以「當月最高 15 分鐘需量」認定 —
            一個月只要有一個區間衝高，整月都要受罰。這正是 M3 負載預測與 LINE
            告警存在的理由：只要成功攔下每月那一兩個尖點，就能安心採用更低的契約容量。
          </p>
        </Card>
      </div>
    </>
  );
}
