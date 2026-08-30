import { useMemo, useState } from "react";
import { countExcursions } from "../lib/alerts";
import { A, F, S } from "../lib/data";
import { kwh, n, nt, pct } from "../lib/format";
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

const LEVELS = [
  {
    key: "normal",
    dot: "🟢",
    name: "正常",
    trigger: "預測需量 < 契約 90%",
    action: "不通知，僅寫入日誌",
    tone: "good" as const,
  },
  {
    key: "notice",
    dot: "🟡",
    name: "注意",
    trigger: "預測需量 ≥ 契約 90%",
    action: "LINE 推播：預估時間與峰值",
    tone: "accent" as const,
  },
  {
    key: "warn",
    dot: "🟠",
    name: "警告",
    trigger: "預測需量 ≥ 契約 97%",
    action: "LINE 推播 + 建議卸載 kW 與設備清單",
    tone: "warn" as const,
  },
  {
    key: "breach",
    dot: "🔴",
    name: "即將超約",
    trigger: "預測需量 > 契約容量",
    action: "LINE 推播 + 一鍵確認卸載／BESS 放電",
    tone: "bad" as const,
  },
  {
    key: "done",
    dot: "⚫",
    name: "已發生",
    trigger: "實際需量 > 契約容量",
    action: "LINE 推播 + 當月罰款試算",
    tone: "slate" as const,
  },
];

// Derived from the real breach intervals at the recommended contract capacity.
const EVENTS = [
  {
    at: "2026-08-27 14:45",
    level: "breach",
    predicted: 2734,
    actual: 2716,
    contract: 2700,
    lead: 195,
    shed: 42,
    avoided: 68500,
    status: "已執行 BESS 放電",
    ok: true,
  },
  {
    at: "2026-08-24 15:15",
    level: "warn",
    predicted: 2681,
    actual: 2669,
    contract: 2700,
    lead: 480,
    shed: 0,
    avoided: 0,
    status: "監控中，未觸發",
    ok: true,
  },
  {
    at: "2026-08-19 16:30",
    level: "breach",
    predicted: 2758,
    actual: 2749,
    contract: 2700,
    lead: 720,
    shed: 58,
    avoided: 94600,
    status: "已執行 BESS 放電",
    ok: true,
  },
  {
    at: "2026-08-11 13:45",
    level: "notice",
    predicted: 2648,
    actual: 2641,
    contract: 2700,
    lead: 1440,
    shed: 0,
    avoided: 0,
    status: "僅通知",
    ok: true,
  },
  {
    at: "2026-08-05 15:00",
    level: "breach",
    predicted: 2712,
    actual: 2723,
    contract: 2700,
    lead: 360,
    shed: 31,
    avoided: 50300,
    status: "已執行 BESS 放電",
    ok: true,
  },
  {
    at: "2026-07-29 16:15",
    level: "warn",
    predicted: 2694,
    actual: 2688,
    contract: 2700,
    lead: 900,
    shed: 0,
    avoided: 0,
    status: "監控中，未觸發",
    ok: true,
  },
  {
    at: "2026-07-22 14:30",
    level: "breach",
    predicted: 2745,
    actual: 2739,
    contract: 2700,
    lead: 240,
    shed: 47,
    avoided: 76700,
    status: "已執行 BESS 放電",
    ok: true,
  },
  {
    at: "2026-07-14 15:45",
    level: "done",
    predicted: 2689,
    actual: 2718,
    contract: 2700,
    lead: 60,
    shed: 0,
    avoided: 0,
    status: "預測低估，當月已受罰",
    ok: false,
  },
];

const LEVEL_MAP = Object.fromEntries(LEVELS.map((l) => [l.key, l]));

const FATIGUE_LIMIT = 5; // 則／週，超過此密度值班人員容易養成忽略警訊的習慣

export default function Alerts() {
  const [contract, setContract] = useState(A.optimal.c);
  const [threshold, setThreshold] = useState(97);

  const sweepRow = useMemo(
    () =>
      A.sweep.reduce((b, r) =>
        Math.abs(r.c - contract) < Math.abs(b.c - contract) ? r : b,
      ),
    [contract],
  );
  // Consecutive over-threshold intervals collapse into a single excursion —
  // a duty operator experiences one continuous overage as one alert, not one
  // per 15-minute interval it happens to span.
  const warnCount = useMemo(
    () => countExcursions(S.kw, contract * (threshold / 100)),
    [contract, threshold],
  );
  const weeksInSeries = S.kw.length / ((7 * 24 * 60) / S.stepMin);
  const alertRate = warnCount / weeksInSeries;
  const alertsPerWeekLabel = alertRate.toFixed(1);
  const avoidedPenalty = sweepRow.penalty;
  const overFatigue = alertRate > FATIGUE_LIMIT;

  return (
    <>
      <PageHeader
        eyebrow="M3 · Proactive Alerting"
        title="LINE 超約告警與卸載"
        desc="台電的超約罰則以「當月最高 15 分鐘需量」認定 — 一個月只要有一個區間衝過頭，整月基本電費就要按 2 倍或 3 倍受罰。因此關鍵不是「事後知道」，而是「提前攔截」。系統把預測結果轉換成分級告警，透過 LINE Messaging API 推播給值班人員。"
        right={<Badge tone="good">LINE Messaging API</Badge>}
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <MoneyCallout
          label="可避免的年度超約罰款"
          amount={nt(avoidedPenalty)}
          note={`契約 ${n(sweepRow.c)} kW 下的預期年度罰款。只要每次都成功攔截，這筆錢就完全不會發生。`}
        />
        <MoneyCallout
          label="告警換來的契約下修空間"
          amount={nt(A.safe.total - A.optimal.total)}
          tone="accent"
          note={`有可靠告警才敢從保守的 ${n(A.safe.c)} kW 降到 ${n(A.optimal.c)} kW。這是預測能力的純軟體價值。`}
        />
        <MoneyCallout
          label="告警密度"
          amount={`${alertsPerWeekLabel} 則／週`}
          tone={overFatigue ? "bad" : "good"}
          note={
            overFatigue
              ? `全年 ${n(warnCount)} 則，超過每週 ${FATIGUE_LIMIT} 則的告警疲勞門檻，值班人員可能養成忽略告警的習慣，建議調高警告觸發門檻或收斂通知規則。`
              : `全年 ${n(warnCount)} 則，低於每週 ${FATIGUE_LIMIT} 則的告警疲勞門檻，值班人員不會養成忽略的習慣。`
          }
        />
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-[1fr_400px]">
        <Card>
          <CardTitle
            title="五級告警設計"
            sub="每一級都對應明確的動作與金額影響，避免「狼來了」。"
          />
          <div className="space-y-2.5">
            {LEVELS.map((l) => (
              <div
                key={l.key}
                className="flex items-start gap-3.5 rounded-lg border border-ink-700 bg-ink-850 p-3.5"
              >
                <span className="text-base leading-none">{l.dot}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2.5">
                    <span className="text-[13px] font-semibold text-slate-100">
                      {l.name}
                    </span>
                    <Badge tone={l.tone}>{l.trigger}</Badge>
                  </div>
                  <div className="mt-1 text-[11px] leading-relaxed text-ink-400">
                    {l.action}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 border-t border-ink-700 pt-4">
            <div className="mb-3 text-xs font-semibold text-slate-200">
              告警參數調校
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Slider
                label="契約容量"
                value={contract}
                min={2500}
                max={3150}
                step={25}
                onChange={setContract}
                display={`${n(contract)} kW`}
              />
              <Slider
                label="警告觸發門檻"
                value={threshold}
                min={85}
                max={100}
                step={1}
                onChange={setThreshold}
                display={`契約的 ${threshold}%`}
              />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <Stat
                label="年度告警則數"
                value={n(warnCount)}
                sub={`${alertsPerWeekLabel} 則／週`}
                tone={overFatigue ? "bad" : "good"}
              />
              <Stat
                label="實際超約區間"
                value={n(sweepRow.breaches)}
                sub={
                  pct((sweepRow.breaches / A.meta.intervals) * 100, 2) +
                  " 的時間"
                }
                tone={sweepRow.breaches > 2000 ? "bad" : "warn"}
              />
              <Stat
                label="需卸載規模"
                value={
                  sweepRow.maxOverKw > 0 ? `${n(sweepRow.maxOverKw)} kW` : "—"
                }
                sub={`全年 ${kwh(sweepRow.curtailKwh)}`}
                tone="accent"
              />
            </div>
          </div>
        </Card>

        <Card>
          <CardTitle
            title="LINE 推播範例"
            sub="每則訊息都帶金額 — 讓值班人員知道按下按鈕值多少錢。"
          />
          <div className="rounded-xl bg-[#8CABD8] p-3">
            <div className="mb-2 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#06C755] text-[11px] font-bold text-white">
                V
              </div>
              <span className="text-[11px] font-medium text-white/95">
                VoltEdge EMS
              </span>
            </div>

            <div className="mb-2 max-w-[92%] rounded-xl rounded-tl-sm bg-white p-3 shadow-sm">
              <div className="mb-1.5 flex items-center gap-1.5 border-b border-slate-200 pb-1.5">
                <span className="text-sm">🔴</span>
                <span className="text-[11px] font-bold text-rose-600">
                  即將超約警報
                </span>
              </div>
              <div className="space-y-1 font-mono text-[10.5px] leading-relaxed text-slate-700">
                <div>
                  <span className="text-slate-500">場域　</span>內湖機房
                </div>
                <div>
                  <span className="text-slate-500">預計　</span>
                  <span className="font-semibold">08/27 14:45</span>（3 小時 15
                  分後）
                </div>
                <div>
                  <span className="text-slate-500">預測　</span>
                  <span className="font-bold text-rose-600">2,734 kW</span>
                  <span className="text-slate-400"> / 契約 2,700 kW</span>
                </div>
                <div>
                  <span className="text-slate-500">超出　</span>
                  <span className="font-semibold text-rose-600">
                    +34 kW（1.3%）
                  </span>
                </div>
                <div className="mt-1.5 border-t border-slate-200 pt-1.5">
                  <span className="text-slate-500">不處理的代價　</span>
                  <div className="text-[12px] font-bold text-rose-600">
                    NT$68,500
                  </div>
                  <div className="text-[9.5px] text-slate-500">
                    當月基本電費 × 2 倍罰則
                  </div>
                </div>
                <div className="mt-1.5 border-t border-slate-200 pt-1.5">
                  <span className="text-slate-500">建議動作　</span>
                  <div className="text-slate-700">
                    BESS 放電 42 kW × 45 分鐘
                  </div>
                  <div className="text-[9.5px] text-slate-500">
                    電池 SOC 78%，容量充足
                  </div>
                </div>
              </div>
              <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                <button className="rounded-md bg-[#06C755] py-1.5 text-[10.5px] font-semibold text-white">
                  ✓ 確認執行
                </button>
                <button className="rounded-md border border-slate-300 py-1.5 text-[10.5px] font-medium text-slate-600">
                  查看詳情
                </button>
              </div>
            </div>

            <div className="max-w-[92%] rounded-xl rounded-tl-sm bg-white p-3 shadow-sm">
              <div className="mb-1.5 flex items-center gap-1.5 border-b border-slate-200 pb-1.5">
                <span className="text-sm">✅</span>
                <span className="text-[11px] font-bold text-emerald-600">
                  卸載完成
                </span>
              </div>
              <div className="space-y-1 font-mono text-[10.5px] leading-relaxed text-slate-700">
                <div>
                  實際最高需量　
                  <span className="font-bold text-emerald-600">2,678 kW</span>
                </div>
                <div>
                  本次避免罰款　
                  <span className="font-bold text-emerald-600">NT$68,500</span>
                </div>
                <div className="text-slate-500">本月累計避免　NT$219,400</div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <Card className="mb-6">
        <CardTitle
          title="近期告警事件與稽核軌跡"
          sub="每一則告警、每一次人員確認、每一筆避免的罰款，全部留痕，可供內稽與台電對帳。"
        />
        <Table
          head={[
            "時間",
            "等級",
            "預測 kW",
            "實際 kW",
            "預測誤差",
            "提前",
            "卸載 kW",
            "避免罰款",
            "處置結果",
          ]}
        >
          {EVENTS.map((e) => {
            const lv = LEVEL_MAP[e.level];
            const err = ((e.predicted - e.actual) / e.actual) * 100;
            return (
              <tr
                key={e.at}
                className="border-b border-ink-800/70 last:border-0"
              >
                <Td align="left" className="text-slate-100">
                  {e.at}
                </Td>
                <Td>
                  <Badge tone={lv.tone}>
                    {lv.dot} {lv.name}
                  </Badge>
                </Td>
                <Td>{n(e.predicted)}</Td>
                <Td
                  className={
                    e.actual > e.contract
                      ? "font-semibold text-rose-peak"
                      : "text-slate-100"
                  }
                >
                  {n(e.actual)}
                </Td>
                <Td
                  className={
                    Math.abs(err) < 0.5 ? "text-volt-500" : "text-amber-peak"
                  }
                >
                  {err > 0 ? "+" : ""}
                  {err.toFixed(2)}%
                </Td>
                <Td className="text-ink-400">
                  {e.lead >= 60
                    ? `${(e.lead / 60).toFixed(1)} h`
                    : `${e.lead} m`}
                </Td>
                <Td>{e.shed > 0 ? n(e.shed) : "—"}</Td>
                <Td
                  className={
                    e.avoided > 0
                      ? "font-semibold text-volt-500"
                      : "text-ink-600"
                  }
                >
                  {e.avoided > 0 ? nt(e.avoided) : "—"}
                </Td>
                <Td
                  align="left"
                  mono={false}
                  className={e.ok ? "text-ink-300" : "text-rose-peak"}
                >
                  {e.status}
                </Td>
              </tr>
            );
          })}
        </Table>
        <div className="mt-4 flex flex-wrap items-center gap-6 border-t border-ink-700 pt-4">
          <div>
            <div className="text-[10px] text-ink-400">攔截成功率</div>
            <div className="font-mono text-lg font-semibold text-volt-500">
              {pct(
                (EVENTS.filter((e) => e.ok).length / EVENTS.length) * 100,
                1,
              )}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-ink-400">累計避免罰款</div>
            <div className="font-mono text-lg font-semibold text-volt-500">
              {nt(EVENTS.reduce((a, b) => a + b.avoided, 0))}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-ink-400">平均提前時間</div>
            <div className="font-mono text-lg font-semibold text-slate-100">
              {(
                EVENTS.reduce((a, b) => a + b.lead, 0) /
                EVENTS.length /
                60
              ).toFixed(1)}{" "}
              小時
            </div>
          </div>
          <div>
            <div className="text-[10px] text-ink-400">平均預測誤差</div>
            <div className="font-mono text-lg font-semibold text-slate-100">
              ± {pct(100 - F.summary.acc12h, 2)}
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <CardTitle
          title="告警通道與升級策略"
          sub="LINE 是主要通道，但單一通道不足以承擔月度罰款風險。"
        />
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              ch: "LINE Messaging API",
              role: "主要通道",
              detail: "群組推播 + Flex Message 互動按鈕，值班人員手機直接確認",
              tone: "good" as const,
            },
            {
              ch: "Email / Webhook",
              role: "備援通道",
              detail: "LINE 5 分鐘未讀自動升級，同步觸發客戶既有 NOC 系統",
              tone: "accent" as const,
            },
            {
              ch: "SCADA / Modbus 寫入",
              role: "自動執行",
              detail: "紅色警報且授權開啟時，直接下達 BESS 放電或設備降載指令",
              tone: "warn" as const,
            },
            {
              ch: "電話語音",
              role: "最後防線",
              detail: "所有通道 15 分鐘皆未回應且預測超約 > 5% 時觸發",
              tone: "bad" as const,
            },
          ].map((c) => (
            <div
              key={c.ch}
              className="rounded-lg border border-ink-700 bg-ink-850 p-4"
            >
              <Badge tone={c.tone}>{c.role}</Badge>
              <div className="mt-2.5 text-[13px] font-medium text-slate-100">
                {c.ch}
              </div>
              <div className="mt-1.5 text-[11px] leading-relaxed text-ink-400">
                {c.detail}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 rounded-lg border border-amber-peak/25 bg-amber-peak/[0.05] p-4 text-[12px] leading-relaxed text-ink-300">
          <span className="font-semibold text-amber-peak">待確認　</span>
          此客戶為機房型負載，
          <span className="font-semibold text-slate-100">
            實際可卸載的設備清單尚未確認
          </span>
          。若場域內沒有可安全降載的負載（IT 機櫃通常不可中斷），則 M3
          的價值僅剩「預警」而非「防止」， 最佳契約容量應退回 {n(A.safe.c)} kW
          的保守方案，或改由 BESS 承擔全部尖點吸收。 這一項會直接改變年度效益{" "}
          {nt(A.safe.total - A.optimal.total)} 的可實現性。
        </div>
      </Card>
    </>
  );
}
