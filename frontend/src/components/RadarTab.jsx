// src/components/RadarTab.jsx
import React, { useMemo } from "react";
import { daysUntil, isDueWithin, getLeasingUrgencyClass } from "../utils/helpers";
import { StatusBadge } from "./common/StatusBadge";

export function RadarTab({ contracts, onOpenDrawer, onOpenWorkQueue, settings }) {
  const orange = settings?.leasingDays?.orange ?? 120;
  
  // Radar zeigt alle Verträge ≤ orange (inkl. überfällig)
  const radarContracts = contracts
    .filter((c) => isDueWithin(c.Ende, orange, { includeOverdue: true }))
    .sort((a, b) => daysUntil(a.Ende) - daysUntil(b.Ende));
  
  const overdueContracts = contracts.filter((c) => {
    const d = daysUntil(c.Ende);
    return d != null && d < 0;
  });

  const topVendor = useMemo(() => {
    const counts = {};
    contracts.forEach((c) => {
      counts[c.Anbieter] = (counts[c.Anbieter] || 0) + 1;
    });
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    return sorted[0] ? sorted[0][0] : "–";
  }, [contracts]);

  const top10 = radarContracts.slice(0, 10);

  return (
    <div>
      {/* KPI-Kacheln */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Fällig (≤ {orange} Tage)</div>
          <div className="kpi-value">{radarContracts.length}</div>
          <div className="kpi-subtitle">Verträge im Radar-Fenster (inkl. überfällig)</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Überfällig</div>
          <div className="kpi-value">{overdueContracts.length}</div>
          <div className="kpi-subtitle">Verträge bereits abgelaufen</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Gesamt Verträge</div>
          <div className="kpi-value">{contracts.length}</div>
          <div className="kpi-subtitle">Alle Leasingverträge</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Top Anbieter</div>
          <div className="kpi-value" style={{ fontSize: "18px" }}>
            {topVendor}
          </div>
          <div className="kpi-subtitle">Meiste Verträge</div>
        </div>
      </div>

      {/* Top 10 Tabelle */}
      <div className="card">
        <div className="card-header">
          <span>Top 10 fällige Verträge</span>
          <button className="btn btn-primary btn-sm" onClick={onOpenWorkQueue}>
            In Arbeitsliste öffnen
          </button>
        </div>
        <div className="card-content card-content-compact">
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Kunde</th>
                  <th>Kundennr.</th>
                  <th>OrderID</th>
                  <th>Produkt</th>
                  <th>Anbieter</th>
                  <th>Ende</th>
                  <th>Tage</th>
                  <th>Status</th>
                  <th>Aktionen</th>
                </tr>
              </thead>
              <tbody>
                {top10.map((c) => (
                  <tr key={c.OrderID} className={getLeasingUrgencyClass(daysUntil(c.Ende), settings).replace('badge-', 'urgency-')}>
                    <td>
                      <div className="font-semibold">{c.Kunde}</div>
                      <div className="text-xs text-muted">
                        {c.Ort} · {c.PLZ}
                      </div>
                    </td>
                    <td>{c.Kundennummer}</td>
                    <td>{c.OrderID}</td>
                    <td>
                      <div className="truncate" style={{ maxWidth: "200px" }}>
                        {c.Produkt}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-purple">{c.Anbieter}</span>
                    </td>
                    <td>{new Date(c.Ende).toLocaleDateString("de-DE")}</td>
                    <td>
                      <span className={`badge ${getLeasingUrgencyClass(daysUntil(c.Ende), settings)}`} title="Tage bis Leasingende">
                        {daysUntil(c.Ende)} Tage
                      </span>
                    </td>
                    <td>
                      <StatusBadge value={c.Status} />
                    </td>
                    <td>
                      <button
                        className="btn btn-sm"
                        onClick={() => onOpenDrawer(c)}
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
