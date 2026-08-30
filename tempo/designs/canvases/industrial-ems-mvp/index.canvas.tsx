// @tempo-home — Tempo home canvas (the workspace Run button opens this). Managed marker; do not remove.
import { Canvas, RouteStoryboard } from "tempo-sdk/canvas";

export default function IndustrialEmsMvpCanvas() {
  return (
    <Canvas name="Industrial EMS MVP">
      <RouteStoryboard
        id="Overview"
        name="總覽儀表板"
        route="/"
        layout={{ x: 0, y: 0, width: 1440, height: 1000 }}
      />
      <RouteStoryboard
        id="Contract"
        name="契約容量最佳化"
        route="/contract"
        layout={{ x: 0, y: 1050, width: 1440, height: 1000 }}
      />
      <RouteStoryboard
        id="Forecast"
        name="負載預測"
        route="/forecast"
        layout={{ x: 0, y: 2100, width: 1440, height: 1000 }}
      />
    </Canvas>
  );
}
