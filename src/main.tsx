import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./index.css";
import Shell from "./components/Shell";
import Overview from "./routes/Overview";
import Ingestion from "./routes/Ingestion";
import Contract from "./routes/Contract";
import Tariff from "./routes/Tariff";
import Bess from "./routes/Bess";
import ForecastPage from "./routes/Forecast";
import Alerts from "./routes/Alerts";
import Deployment from "./routes/Deployment";
import Roadmap from "./routes/Roadmap";
import Value from "./routes/Value";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route path="/" element={<Overview />} />
          <Route path="/ingestion" element={<Ingestion />} />
          <Route path="/contract" element={<Contract />} />
          <Route path="/tariff" element={<Tariff />} />
          <Route path="/bess" element={<Bess />} />
          <Route path="/forecast" element={<ForecastPage />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/deployment" element={<Deployment />} />
          <Route path="/roadmap" element={<Roadmap />} />
          <Route path="/value" element={<Value />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
