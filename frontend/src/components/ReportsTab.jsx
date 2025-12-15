// src/components/ReportsTab.jsx
import React from "react";

export function ReportsTab() {
  const reports = [
    "Anbieter-Verteilung",
    "Status-Verteilung",
    "Mitarbeiter-Performance",
    "Saisonale Trends",
    "Produkt-Beliebtheit",
  ];

  return (
    <div className="card">
      <div className="card-header">
        <span>Berichte (Stub)</span>
        <span className="text-xs text-muted">
          Zukünftige KPI-Dashboards & Analysen
        </span>
      </div>
      <div className="card-content">
        <ul className="list-disc ml-lg">
          {reports.map((r) => (
            <li key={r} className="text-sm text-muted">
              {r}
            </li>
          ))}
        </ul>
        <p className="mt-lg text-sm">
          Diese Sektion ist für zukünftige Erweiterungen vorgesehen, um tiefergehende Analysen der Vertragsdaten zu ermöglichen.
        </p>
      </div>
    </div>
  );
}
