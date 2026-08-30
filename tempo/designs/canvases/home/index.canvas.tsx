// @tempo-home — Tempo home canvas (the workspace Run button opens this). Managed marker; do not remove.
//
// VoltEdge EMS — every surface of the 工商儲能 EMS prototype, rendered live from
// the real app dev server. Run (workspace header) opens this canvas beside the
// app's dev-server logs.
//
// Reading order: 營運總覽 → 財務效益 → M1 資料/契約 → M2 電價/投資 →
// M3 預測/告警 → M4 部署 → Phase 2 智能調度.

import { Canvas, RouteStoryboard } from "tempo-sdk/canvas";

export default function HomeCanvas() {
  return (
    <Canvas name="Home" backgroundColor="#070b14">
      {/* Row 1 — the two pages an executive opens first */}
      <RouteStoryboard
        id="Home"
        name="總覽儀表板 · Operations Overview (/)"
        route="/"
        layout={{ x: 0, y: 0, width: 1440, height: 1720 }}
      />
      <RouteStoryboard
        id="Value"
        name="財務效益總表 · Financial Summary"
        route="/value"
        layout={{ x: 1540, y: 0, width: 1440, height: 1720 }}
      />
      <RouteStoryboard
        id="Contract"
        name="M1 · 契約容量最佳化（零資本支出年省 NT$1,034,082）"
        route="/contract"
        layout={{ x: 3080, y: 0, width: 1440, height: 1720 }}
      />

      {/* Row 2 — the money models */}
      <RouteStoryboard
        id="Bess"
        name="M2 · BESS 投資試算 IRR / NPV / LCOS"
        route="/bess"
        layout={{ x: 0, y: 1820, width: 1440, height: 1860 }}
      />
      <RouteStoryboard
        id="Forecast"
        name="M3 · 負載預測 12–48h 滾動（實測 99.16%）"
        route="/forecast"
        layout={{ x: 1540, y: 1820, width: 1440, height: 1780 }}
      />
      <RouteStoryboard
        id="Alerts"
        name="M3 · LINE 超約告警與卸載"
        route="/alerts"
        layout={{ x: 3080, y: 1820, width: 1440, height: 1720 }}
      />

      {/* Row 3 — the plumbing */}
      <RouteStoryboard
        id="Ingestion"
        name="M1 · 台電 15 分鐘資料擷取"
        route="/ingestion"
        layout={{ x: 0, y: 3780, width: 1440, height: 1680 }}
      />
      <RouteStoryboard
        id="Tariff"
        name="M2 · TOU 帳單還原引擎（台電高壓三段式）"
        route="/tariff"
        layout={{ x: 1540, y: 3780, width: 1440, height: 1680 }}
      />
      <RouteStoryboard
        id="Deployment"
        name="M4 · 彈性部署 SaaS / On-Prem / Hybrid"
        route="/deployment"
        layout={{ x: 3080, y: 3780, width: 1440, height: 1560 }}
      />

      {/* Row 4 — reserved scope */}
      <RouteStoryboard
        id="Roadmap"
        name="Phase 2 · 智能即時調度 Intelligent Dispatch"
        route="/roadmap"
        layout={{ x: 0, y: 5560, width: 1440, height: 1620 }}
      />
    </Canvas>
  );
}
