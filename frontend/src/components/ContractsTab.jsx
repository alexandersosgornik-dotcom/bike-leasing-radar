// src/components/ContractsTab.jsx
import React, { useState, useMemo } from "react";
import { daysUntil, daysSince, getLeasingUrgencyClass, getServiceUrgencyClass, isInProgress } from "../utils/helpers";
import { StatusBadge } from "./common/StatusBadge";
import { Tooltip } from "./common/Tooltip";

function ContractRow({ contract, onOpenDrawer, settings, selectedContracts, handleSelectContract }) {
  const days = daysUntil(contract.Ende);
  const serviceDays = daysSince(contract.Start);
  const leasingClass = getLeasingUrgencyClass(days, settings);
  const serviceClass = getServiceUrgencyClass(serviceDays, settings);

  return (
    <tr key={contract.OrderID} className={leasingClass.replace('badge-', 'urgency-')}>
      <td>
        <input
          type="checkbox"
          checked={selectedContracts.includes(contract.OrderID)}
          onChange={() => handleSelectContract(contract.OrderID)}
        />
      </td>
      <td>
        <div className="font-semibold">
          {contract.Kunde || (contract.Vorname && contract.Nachname ? `${contract.Vorname} ${contract.Nachname}` : contract.Vorname || contract.Nachname || "–")}
        </div>
        <div className="text-xs text-muted">
          {contract.PLZ ? `${contract.PLZ}` : ""}
          {contract.PLZ && contract.Ort ? " · " : ""}
          {contract.Ort || ""}
          {!contract.PLZ && !contract.Ort && "–"}
        </div>
      </td>
      <td>{contract.Kundennummer}</td>
      <td>{contract.OrderID}</td>
      <td>
        <div className="truncate" style={{ maxWidth: "200px" }}>
          {contract.Produkt}
        </div>
      </td>
      <td>
        <span className="badge badge-purple">{contract.Anbieter}</span>
      </td>
      <td>{new Date(contract.Start).toLocaleDateString("de-DE")}</td>
      <td>{new Date(contract.Ende).toLocaleDateString("de-DE")}</td>
      <td>
        <Tooltip text="Tage bis Leasingende">
          <span className={`badge ${leasingClass}`}>
            {days} Tage
          </span>
        </Tooltip>
        <Tooltip text={`Service-Dringlichkeit (Tage seit Start: ${serviceDays})`}>
          <span className={`badge ${serviceClass}`}>
            S
          </span>
        </Tooltip>
        {contract.LetzteInspektion && daysSince(contract.LetzteInspektion) > 365 && (
          <Tooltip text={`Inspektion überfällig (letzte Inspektion: ${new Date(contract.LetzteInspektion).toLocaleDateString("de-DE")})`}>
            <span className="badge badge-red">
              ⚠️
            </span>
          </Tooltip>
        )}
      </td>
      <td>
        <StatusBadge value={contract.Status} />
      </td>
      <td>{contract.Mitarbeiter || "–"}</td>
      <td>
        <button
          className="btn btn-sm btn-primary"
          onClick={(e) => {
            e.stopPropagation();
            onOpenDrawer(contract);
          }}
          style={{ position: 'relative', zIndex: 1 }}
        >
          Workflow öffnen
        </button>
      </td>
    </tr>
  );
}

export function ContractsTab({ contracts, onOpenDrawer, settings, employees, bulkUpdateStatusAndAssignee, currentUser, isAdmin, statusFilter }) {
  
  // WICHTIG: Alle Benutzer sehen IMMER alle Verträge (keine Filterung nach Mitarbeiter)
  // Dies stellt sicher, dass alle Benutzer die gleiche Anzahl von Verträgen sehen
  const filteredContracts = useMemo(() => {
    if (!contracts || contracts.length === 0) {
      return [];
    }
    
    console.log(`[ContractsTab] statusFilter: "${statusFilter}"`);
    console.log(`[ContractsTab] Gesamt Verträge: ${contracts.length}`);
    
    let filtered = contracts;
    
    // Wenn Status-Filter "in_progress" gesetzt ist, zeige NUR Verträge mit ECHTEM aktiven Status
    // WICHTIG: "Nicht kontaktiert" gehört NICHT dazu!
    if (statusFilter === "in_progress") {
      filtered = contracts.filter(c => {
        const status = String(c.Status || "").trim();
        
        // ENTFERNE: "Nicht kontaktiert" - diese gehören NICHT in "In Bearbeitung"
        if (status === "Nicht kontaktiert" || status === "") {
          return false;
        }
        
        // ENTFERNE: "Abgeschlossen"
        if (status === "Abgeschlossen") {
          return false;
        }
        
        // ENTFERNE: "Angerufen – kein Interesse"
        if (status === "Angerufen – kein Interesse") {
          return false;
        }
        
        // NUR Verträge mit echtem aktiven Status sind "In Bearbeitung"
        // Beispiele: "In Bearbeitung", "Angerufen – Rückruf geplant", "Termin vereinbart", etc.
        return true;
      });
    } else {
      // KEINE Filterung nach Mitarbeiter - alle Benutzer sehen alle Verträge
      
      // Wenn Status-Filter gesetzt ist (z.B. vom Dashboard), filtere nach Status
      if (statusFilter && statusFilter !== "Alle") {
        // Normaler Status-Filter
        filtered = filtered.filter(c => c.Status === statusFilter);
      }
    }
    
    return filtered;
  }, [contracts, currentUser, isAdmin, statusFilter]);
  
  // Standardsortierung: Nach Ende-Datum, aufsteigend (dringendste zuerst)
  const sortedContracts = useMemo(() => {
    if (!filteredContracts || filteredContracts.length === 0) {
      return [];
    }
    
    // ABSOLUTE SICHERHEIT: Filtere NOCHMAL alle "Nicht kontaktiert" Verträge heraus
    // Das stellt sicher, dass wirklich KEINE "Nicht kontaktiert" Verträge angezeigt werden
    let safeFiltered = filteredContracts.filter(c => {
      const status = String(c.Status || "").trim();
      // ENTFERNE definitiv alle "Nicht kontaktiert" Verträge - KEINE AUSNAHME
      if (status === "Nicht kontaktiert") {
        console.warn(`[ContractsTab] ENTFERNE "Nicht kontaktiert" Vertrag: ${c.OrderID}`);
        return false;
      }
      // ENTFERNE leere Status
      if (!status) {
        return false;
      }
      return true;
    });
    
    return [...safeFiltered].sort((a, b) => {
      const dateA = a.Ende ? new Date(a.Ende) : new Date(0);
      const dateB = b.Ende ? new Date(b.Ende) : new Date(0);
      return dateA - dateB;
    });
  }, [filteredContracts]);
  const [selectedContracts, setSelectedContracts] = useState([]);
  const [bulkAction, setBulkAction] = useState("");
  const [bulkValue, setBulkValue] = useState("");

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedContracts(sortedContracts.map((c) => c.OrderID));
    } else {
      setSelectedContracts([]);
    }
  };

  const handleSelectContract = (orderID) => {
    setSelectedContracts(prev =>
      prev.includes(orderID)
        ? prev.filter(id => id !== orderID)
        : [...prev, orderID]
    );
  };

  const handleBulkApply = () => {
    if (selectedContracts.length === 0 || !bulkAction || !bulkValue) return;

    let field = "";
    if (bulkAction === "status") field = "Status";
    if (bulkAction === "employee") field = "Mitarbeiter";

    if (field) {
      bulkUpdateStatusAndAssignee(selectedContracts, bulkValue, field);
      setSelectedContracts([]);
      setBulkAction("");
      setBulkValue("");
    }
  };

  const isAllSelected = sortedContracts.length > 0 && selectedContracts.length === sortedContracts.length;

  return (
    <div className="card">
      <div className="card-header">
        <span>
          {isAdmin ? "Alle Verträge" : "Meine Verträge"}
          {statusFilter && statusFilter !== "Alle" && statusFilter !== "in_progress" && ` - ${statusFilter}`}
          {statusFilter === "in_progress" && " - In Bearbeitung"}
          {" "}({sortedContracts.length})
        </span>
        <span className="text-xs text-muted">
          {isAdmin ? "Vollständige Liste" : `Verträge von ${currentUser || "Mitarbeiter"}`}
          {statusFilter === "in_progress" && " • Alle aktiven Verträge (außer 'Nicht kontaktiert' und 'Abgeschlossen')"}
          {statusFilter && statusFilter !== "Alle" && statusFilter !== "in_progress" && ` • Gefiltert nach Status: ${statusFilter}`}
        </span>
      </div>
      <div className="card-content card-content-compact">
        {/* Bulk Actions Bar */}
        <div className="bulk-actions-bar">
          <span className="text-sm font-semibold">{selectedContracts.length} Verträge ausgewählt</span>
          <select
            className="select select-sm"
            value={bulkAction}
            onChange={(e) => { setBulkAction(e.target.value); setBulkValue(""); }}
          >
            <option value="">Aktion wählen</option>
            <option value="status">Status ändern</option>
            <option value="employee">Mitarbeiter zuweisen</option>
          </select>

          {bulkAction === "status" && (
            <select
              className="select select-sm"
              value={bulkValue}
              onChange={(e) => setBulkValue(e.target.value)}
            >
              <option value="">Neuen Status wählen</option>
              {["Nicht kontaktiert", "Angerufen – Rückruf geplant", "Angebot geschickt", "Angerufen – kein Interesse", "Abgeschlossen"].map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          )}

          {bulkAction === "employee" && (
            <select
              className="select select-sm"
              value={bulkValue}
              onChange={(e) => setBulkValue(e.target.value)}
            >
              <option value="">Mitarbeiter wählen</option>
              {employees.map(e => (
                <option key={e} value={e}>{e}</option>
              ))}
            </select>
          )}

          <button
            className="btn btn-sm btn-primary"
            onClick={handleBulkApply}
            disabled={selectedContracts.length === 0 || !bulkValue}
          >
            Anwenden
          </button>
        </div>

        {sortedContracts.length === 0 ? (
          <div style={{
            padding: "60px 20px",
            textAlign: "center",
            color: "var(--color-muted)"
          }}>
            <div style={{ fontSize: "48px", marginBottom: "16px" }}>📋</div>
            <div style={{ fontSize: "18px", fontWeight: "600", marginBottom: "8px", color: "var(--color-text)" }}>
              Keine Verträge gefunden
            </div>
            <div style={{ fontSize: "14px" }}>
              {contracts.length === 0 
                ? "Es sind noch keine Verträge im System vorhanden. Importieren Sie Verträge über den Import-Button."
                : statusFilter === "in_progress"
                ? isAdmin
                  ? `Keine Verträge in Bearbeitung gefunden. Von ${contracts.length} Verträgen haben ${contracts.filter(c => !isInProgress(c.Status)).length} einen inaktiven Status (z.B. "Nicht kontaktiert", "Abgeschlossen").`
                  : "Sie haben aktuell keine Verträge in Bearbeitung."
                : "Die Filter haben keine Verträge gefunden. Bitte passen Sie die Filter an."}
            </div>
            {statusFilter === "in_progress" && contracts.length > 0 && (
              <div style={{ 
                fontSize: "12px", 
                marginTop: "16px", 
                padding: "12px", 
                background: "#f3f4f6", 
                borderRadius: "6px",
                textAlign: "left",
                maxWidth: "600px",
                margin: "16px auto 0"
              }}>
                <strong>ℹ️ Hinweis:</strong> Verträge sind "In Bearbeitung", wenn sie einen aktiven Status haben:
                <ul style={{ marginTop: "8px", paddingLeft: "20px" }}>
                  <li>✓ "Angerufen – Rückruf geplant"</li>
                  <li>✓ "Beratungstermin vereinbart"</li>
                  <li>✓ "Beratung durchgeführt"</li>
                  <li>✓ "Angebot geschickt"</li>
                  <li>✓ "In Bearbeitung" (Service)</li>
                  <li>✓ etc.</li>
                </ul>
                <div style={{ marginTop: "8px" }}>
                  <strong>Nicht in Bearbeitung:</strong> "Nicht kontaktiert", "Abgeschlossen", "Angerufen – kein Interesse"
                </div>
              </div>
            )}
          </div>
        ) : (
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>
                  <input type="checkbox" checked={isAllSelected} onChange={handleSelectAll} />
                </th>
                <th>Kunde</th>
                <th>Kundennr.</th>
                <th>OrderID</th>
                <th>Produkt</th>
                <th>Anbieter</th>
                <th>Start</th>
                <th>Ende</th>
                <th>Tage</th>
                <th>Status</th>
                <th>Mitarbeiter</th>
                <th>Workflow</th>
              </tr>
            </thead>
            <tbody>
              {sortedContracts.map((contract) => (
                <ContractRow
                  key={contract.OrderID}
                  contract={contract}
                  onOpenDrawer={onOpenDrawer}
                  settings={settings}
                  selectedContracts={selectedContracts}
                  handleSelectContract={handleSelectContract}
                />
              ))}
            </tbody>
          </table>
        </div>
        )}
      </div>
    </div>
  );
}
