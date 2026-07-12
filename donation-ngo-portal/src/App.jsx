import { useState } from "react";
import NgoSelector from "./components/NgoSelector.jsx";
import DemandRegistry from "./components/DemandRegistry.jsx";
import IncomingDonations from "./components/IncomingDonations.jsx";
import "./portal.css";

export default function App() {
  const [ngo, setNgo] = useState(null);
  const [tab, setTab] = useState("demands");

  if (!ngo) {
    return <NgoSelector onSelect={setNgo} />;
  }

  return (
    <div>
      <div className="portal-header">
        <div>
          <div className="portal-header__title">{ngo.name}</div>
          <div className="portal-header__ngo">{ngo.email}</div>
        </div>
        <button className="portal-header__switch" onClick={() => setNgo(null)}>
          Switch organization
        </button>
      </div>

      <div className="portal-tabs">
        <button className={`portal-tab ${tab === "demands" ? "active" : ""}`} onClick={() => setTab("demands")}>
          Demand registry
        </button>
        <button className={`portal-tab ${tab === "donations" ? "active" : ""}`} onClick={() => setTab("donations")}>
          Incoming donations
        </button>
      </div>

      {tab === "demands" && <DemandRegistry ngo={ngo} />}
      {tab === "donations" && <IncomingDonations ngo={ngo} />}
    </div>
  );
}
