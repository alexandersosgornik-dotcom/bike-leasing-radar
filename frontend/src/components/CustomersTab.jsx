// src/components/CustomersTab.jsx
import React, { useMemo } from "react";
import { getCustomerKey } from "../utils/helpers";

export function CustomersTab({ contracts, onOpenDrawer }) {
  const customers = useMemo(() => {
    const map = new Map();
    contracts.forEach((c) => {
      // Verwende die intelligente Kundenerkennung
      const key = getCustomerKey(c);
      if (!map.has(key)) {
        map.set(key, {
          key: key,
          name: c.Kunde || `${c.Vorname || ""} ${c.Nachname || ""}`.trim(),
          kundennummer: c.Kundennummer,
          ort: c.Ort,
          plz: c.PLZ,
          email: c.Email,
          telefon: c.Telefon,
          contracts: [],
          count: 0,
          unternehmen: c.Unternehmen,
          // Aktive Verträge (nicht abgeschlossen)
          activeCount: 0,
        });
      }
      const customer = map.get(key);
      customer.contracts.push(c);
      customer.count++;
      // Zähle aktive Verträge (nicht abgeschlossen)
      if (c.Status !== "Abgeschlossen" && c.Status !== "Angerufen – kein Interesse") {
        customer.activeCount++;
      }
    });
    return Array.from(map.values())
      .sort((a, b) => b.count - a.count); // Sortiere nach Anzahl Verträge (absteigend)
  }, [contracts]);

  return (
    <div className="card">
      <div className="card-header">
        <span>Kunden ({customers.length})</span>
        <span className="text-xs text-muted">Übersicht aller Kunden</span>
      </div>
      <div className="card-content card-content-compact">
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Kunde</th>
                <th>Kundennr.</th>
                <th>Ort</th>
                <th>Unternehmen</th>
                <th>Verträge</th>
                <th>Kontakt</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.key || c.kundennummer || c.name}>
                  <td>
                    <div className="font-semibold">{c.name}</div>
                    {c.email && (
                      <div className="text-xs text-muted">{c.email}</div>
                    )}
                  </td>
                  <td>{c.kundennummer || "–"}</td>
                  <td>
                    {c.ort && c.plz ? `${c.ort} · ${c.plz}` : c.ort || c.plz || "–"}
                  </td>
                  <td>{c.unternehmen || "Privat"}</td>
                  <td>
                    <span className="badge badge-purple" title={`${c.activeCount} aktiv`}>
                      {c.count} {c.count === 1 ? "Vertrag" : "Verträge"}
                    </span>
                    {c.activeCount > 0 && c.activeCount < c.count && (
                      <span className="badge badge-green ml-xs" title={`${c.activeCount} aktive Verträge`}>
                        {c.activeCount} aktiv
                      </span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      {c.email && (
                        <a href={`mailto:${c.email}?subject=${encodeURIComponent(`Bike Leasing - ${c.contracts[0]?.Anbieter || 'Anfrage'}`)}`} className="text-blue">
                          E-Mail
                        </a>
                      )}
                      {c.telefon && (
                        <a href={`tel:${c.telefon}`} className="text-blue">
                          Anrufen
                        </a>
                      )}
                      {c.contracts.length > 0 && (
                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => {
                            // Öffne den ersten aktiven Vertrag, oder den ersten, falls kein aktiver vorhanden
                            const activeContract = c.contracts.find(
                              contract => contract.Status !== "Abgeschlossen" && contract.Status !== "Angerufen – kein Interesse"
                            ) || c.contracts[0];
                            if (activeContract && onOpenDrawer) {
                              onOpenDrawer(activeContract);
                            }
                          }}
                          title={`${c.contracts.length} Verträge anzeigen`}
                        >
                          Details
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
