import { NavLink, Outlet } from "react-router-dom";
import { A } from "../lib/data";
import { nt } from "../lib/format";

const NAV = [
  {
    section: "營運",
    items: [{ to: "/", label: "總覽儀表板", icon: "◈", end: true }],
  },
  {
    section: "M1 · 資料與契約",
    items: [
      { to: "/ingestion", label: "台電資料擷取", icon: "⇩" },
      { to: "/contract", label: "契約容量最佳化", icon: "▤" },
    ],
  },
  {
    section: "M2 · 電價與投資",
    items: [
      { to: "/tariff", label: "TOU 帳單還原", icon: "₸" },
      { to: "/bess", label: "BESS 投資試算", icon: "▮" },
    ],
  },
  {
    section: "M3 · 預測與告警",
    items: [
      { to: "/forecast", label: "負載預測", icon: "∿" },
      { to: "/alerts", label: "LINE 超約告警", icon: "◉" },
    ],
  },
  {
    section: "M4 · 平台",
    items: [
      { to: "/deployment", label: "彈性部署", icon: "⬡" },
      { to: "/roadmap", label: "Phase 2 智能調度", icon: "◐" },
    ],
  },
  {
    section: "成果",
    items: [{ to: "/value", label: "財務效益總表", icon: "＄" }],
  },
];

export default function Shell() {
  return (
    <div className="flex h-full bg-ink-950">
      <aside className="flex w-60 shrink-0 flex-col border-r border-ink-700/60 bg-ink-900">
        <div className="flex items-center gap-2.5 border-b border-ink-700/60 px-5 py-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-volt-500 font-mono text-base font-bold text-ink-950">
            V
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-white">
              VoltEdge EMS
            </div>
            <div className="text-[10px] tracking-wide text-ink-400">
              工商儲能能源管理
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {NAV.map((group) => (
            <div key={group.section} className="mb-5">
              <div className="mb-1.5 px-2 text-[10px] font-semibold tracking-[0.14em] text-ink-600 uppercase">
                {group.section}
              </div>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={"end" in item ? (item.end as boolean) : false}
                  className={({ isActive }) =>
                    `mb-0.5 flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors ${
                      isActive
                        ? "bg-volt-500/10 font-medium text-volt-400"
                        : "text-ink-300 hover:bg-ink-800 hover:text-white"
                    }`
                  }
                >
                  <span className="w-3.5 text-center font-mono text-xs opacity-70">
                    {item.icon}
                  </span>
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="border-t border-ink-700/60 p-3">
          <div className="rounded-lg bg-ink-850 p-3">
            <div className="text-[10px] tracking-wide text-ink-400">
              目前分析標的
            </div>
            <div className="mt-1 text-xs font-medium text-slate-200">
              {A.meta.customer}
            </div>
            <div className="mt-0.5 font-mono text-[10px] text-ink-400">
              {A.meta.meterId}
            </div>
            <div className="mt-2 border-t border-ink-700 pt-2">
              <div className="text-[10px] text-ink-400">年度可實現節省</div>
              <div className="font-mono text-sm font-semibold text-volt-500">
                {nt(A.baseline.total - A.recommended.annualBill)}
              </div>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[1400px] px-8 py-7">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-mid/20 bg-sky-mid/[0.06] px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-7 w-7 items-center justify-center rounded-full border border-sky-mid/40 bg-sky-mid/10 text-xs text-sky-mid">
                MVP
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-100">
                  EMS decision cockpit
                </div>
                <div className="text-[11px] text-ink-400">
                  模型試算環境 · 不會直接控制 BESS 或 PLC
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-ink-400">
              <span>
                <i className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-volt-500" />
                資料已同步
              </span>
              <span className="font-mono">
                最後更新 {A.meta.to.slice(0, 16)}
              </span>
            </div>
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
