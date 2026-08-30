import { useState } from "react";
import {
  Badge,
  Card,
  CardTitle,
  PageHeader,
  Table,
  Td,
} from "../components/ui";

type Mode = "cloud" | "onprem" | "hybrid";

const MODES: Record<
  Mode,
  {
    name: string;
    tagline: string;
    tone: "good" | "accent" | "warn";
    fit: string;
    data: string;
    ops: string;
    license: string;
    price: string;
    sla: string;
  }
> = {
  cloud: {
    name: "SaaS 雲端",
    tagline: "多租戶，開箱即用",
    tone: "good",
    fit: "一般工商用戶、連鎖零售、中小型工廠",
    data: "用電資料上傳至雲端（AWS 台北 Region / GCP 台灣）",
    ops: "客戶零維運，自動更新",
    license: "月租訂閱，依契約容量級距計價",
    price: "低 — 無需自建機房與人力",
    sla: "99.9%，由供應商承擔",
  },
  onprem: {
    name: "On-Prem 地端",
    tagline: "資料完全不出場域",
    tone: "accent",
    fit: "電信、金融、半導體、政府機關等有資安稽核要求者",
    data: "全部留在客戶內網，無任何對外必要連線",
    ops: "客戶 IT 維運，供應商提供離線更新包",
    license: "永久授權 + 年度維護，離線金鑰驗證",
    price: "高 — 需自備伺服器與 IT 人力",
    sla: "依客戶內部 SLA",
  },
  hybrid: {
    name: "Hybrid 混合",
    tagline: "資料留地端，管理上雲",
    tone: "warn",
    fit: "多廠區集團、有跨廠比較需求但仍受資安限制者",
    data: "原始資料留地端，僅上傳去識別化聚合指標",
    ops: "地端資料層客戶維運，管理層供應商維運",
    license: "訂閱 + 地端節點授權",
    price: "中",
    sla: "管理層 99.9%，資料層依客戶",
  },
};

const STACK = [
  {
    layer: "接入層",
    comps: [
      "台電電子帳單擷取器",
      "AMI API Connector",
      "Modbus / IEC 61850 閘道器",
      "CSV 批次匯入",
    ],
    note: "地端部署時此層必須完全在內網",
  },
  {
    layer: "資料層",
    comps: [
      "TimescaleDB（時序）",
      "PostgreSQL（設定與稽核）",
      "物件儲存（報表歸檔）",
    ],
    note: "單一容器組合，支援離線備份還原",
  },
  {
    layer: "運算層",
    comps: [
      "電價引擎",
      "契約容量最佳化器",
      "BESS 調度模擬器",
      "負載預測服務",
      "財務模型引擎",
    ],
    note: "純 CPU 運算，無 GPU 依賴，可離線執行",
  },
  {
    layer: "應用層",
    comps: ["Web 儀表板", "REST / GraphQL API", "報表產生器", "LINE Bot 服務"],
    note: "LINE 為唯一必要外連；地端可改為內部 IM Webhook",
  },
  {
    layer: "整合層",
    comps: ["SCADA 寫回", "ERP 電費傳票", "SSO / LDAP", "Prometheus 指標輸出"],
    note: "可選，依客戶既有系統開啟",
  },
];

const MATRIX = [
  {
    item: "資料落地位置",
    cloud: "供應商雲端",
    onprem: "客戶內網",
    hybrid: "地端（聚合值上雲）",
  },
  {
    item: "對外網路需求",
    cloud: "必要",
    onprem: "無（LINE 可改內部 IM）",
    hybrid: "僅管理層",
  },
  { item: "契約容量最佳化", cloud: "✓", onprem: "✓", hybrid: "✓" },
  { item: "TOU 帳單還原", cloud: "✓", onprem: "✓", hybrid: "✓" },
  { item: "BESS 投資試算", cloud: "✓", onprem: "✓", hybrid: "✓" },
  { item: "負載預測（12–48h）", cloud: "✓", onprem: "✓", hybrid: "✓" },
  { item: "LINE 超約告警", cloud: "✓", onprem: "需白名單放行", hybrid: "✓" },
  {
    item: "BESS 即時調度（P2）",
    cloud: "需低延遲專線",
    onprem: "✓ 最佳",
    hybrid: "✓",
  },
  { item: "跨廠區比較", cloud: "✓", onprem: "單廠", hybrid: "✓" },
  {
    item: "軟體更新",
    cloud: "自動",
    onprem: "離線包，季度",
    hybrid: "管理層自動",
  },
  {
    item: "導入時程",
    cloud: "1–2 天",
    onprem: "3–5 個工作天",
    hybrid: "5–8 個工作天",
  },
];

export default function Deployment() {
  const [mode, setMode] = useState<Mode>("onprem");
  const m = MODES[mode];

  return (
    <>
      <PageHeader
        eyebrow="M4 · Deployment"
        title="彈性部署：雲端 / 地端 / 混合"
        desc="同一套程式碼，三種部署形態，功能完全一致。台灣的電信、金融與半導體客戶普遍不允許用電資料上雲 — 純 SaaS 方案在這些客戶的資安審查會直接出局。這是能不能簽下大單的門檻，不是加分項。"
        right={<Badge tone="accent">單一 build，多形態部署</Badge>}
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        {(Object.keys(MODES) as Mode[]).map((k) => {
          const d = MODES[k];
          const active = k === mode;
          return (
            <button
              key={k}
              onClick={() => setMode(k)}
              className={`rounded-xl border p-5 text-left transition-colors ${
                active
                  ? "border-volt-500/50 bg-volt-500/[0.06]"
                  : "border-ink-700 bg-ink-900/70 hover:border-ink-600"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-100">
                  {d.name}
                </span>
                <Badge tone={d.tone}>{active ? "檢視中" : "選擇"}</Badge>
              </div>
              <div className="mt-1.5 text-xs text-ink-400">{d.tagline}</div>
              <div className="mt-4 space-y-2 border-t border-ink-700 pt-3 text-[11px]">
                <div>
                  <span className="text-ink-400">適用　</span>
                  <span className="text-slate-200">{d.fit}</span>
                </div>
                <div>
                  <span className="text-ink-400">資料　</span>
                  <span className="text-slate-200">{d.data}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-[1fr_400px]">
        <Card>
          <CardTitle
            title="系統分層架構"
            sub={`目前檢視：${m.name}。地端部署時整個堆疊打包為單一 docker compose，不需要外部託管服務。`}
          />
          <div className="space-y-3">
            {STACK.map((s, i) => (
              <div key={s.layer} className="relative">
                {i < STACK.length - 1 && (
                  <div className="absolute top-full left-6 h-3 w-px bg-ink-700" />
                )}
                <div className="rounded-lg border border-ink-700 bg-ink-850 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-[13px] font-semibold text-slate-100">
                      {s.layer}
                    </span>
                    <span className="text-right text-[10px] text-ink-600">
                      {s.note}
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {s.comps.map((c) => (
                      <span
                        key={c}
                        className="rounded-md border border-ink-600 bg-ink-800 px-2 py-1 font-mono text-[10px] text-ink-300"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardTitle title={`${m.name} — 部署細節`} />
            <div className="space-y-3 text-[12px]">
              {[
                ["適用客戶", m.fit],
                ["資料落地", m.data],
                ["維運模式", m.ops],
                ["授權方式", m.license],
                ["客戶端成本", m.price],
                ["可用性 SLA", m.sla],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="border-b border-ink-800 pb-2.5 last:border-0"
                >
                  <div className="text-[10px] text-ink-400">{k}</div>
                  <div className="mt-0.5 leading-relaxed text-slate-200">
                    {v}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardTitle
              title="地端安裝"
              sub="客戶 IT 只需要一台機器與 Docker。"
            />
            <pre className="overflow-x-auto rounded-lg border border-ink-700 bg-ink-950 p-3.5 font-mono text-[10.5px] leading-relaxed text-ink-300">
              <code>{`# 1. 載入離線映像檔（無需外網）
docker load -i voltedge-ems-v1.0.tar

# 2. 匯入授權金鑰
./voltedge license import site.key

# 3. 設定台電電號與費率版本
cp config.example.yml config.yml
vi config.yml

# 4. 啟動
docker compose up -d

# 5. 匯入歷史用電資料
./voltedge import --csv taipower_15min.csv`}</code>
            </pre>
            <div className="mt-3 space-y-1.5 text-[11px] text-ink-400">
              <div className="flex justify-between">
                <span>最低硬體</span>
                <span className="font-mono text-slate-200">
                  4 vCPU / 16 GB / 500 GB SSD
                </span>
              </div>
              <div className="flex justify-between">
                <span>GPU 需求</span>
                <span className="font-mono text-slate-200">無</span>
              </div>
              <div className="flex justify-between">
                <span>對外連線</span>
                <span className="font-mono text-slate-200">
                  無（LINE 選配）
                </span>
              </div>
              <div className="flex justify-between">
                <span>預期導入時程</span>
                <span className="font-mono text-slate-200">3–5 個工作天</span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <CardTitle
          title="功能對照矩陣"
          sub="唯一的實質差異在對外連線與跨廠比較，核心分析能力三種形態完全一致。"
        />
        <Table head={["項目", "SaaS 雲端", "On-Prem 地端", "Hybrid 混合"]}>
          {MATRIX.map((r) => (
            <tr
              key={r.item}
              className="border-b border-ink-800/70 last:border-0"
            >
              <Td align="left" mono={false} className="text-slate-100">
                {r.item}
              </Td>
              {([r.cloud, r.onprem, r.hybrid] as const).map((v, i) => (
                <Td
                  key={i}
                  mono={false}
                  className={
                    v === "✓"
                      ? "text-volt-500"
                      : v.includes("需") || v.includes("單廠")
                        ? "text-amber-peak"
                        : "text-ink-300"
                  }
                >
                  {v}
                </Td>
              ))}
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
