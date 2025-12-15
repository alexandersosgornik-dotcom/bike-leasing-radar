// src/components/WorkQueueTab.jsx
import React, { useMemo, useState, useEffect } from "react";
import { daysUntil, isDueWithin, getLeasingUrgencyClass, getServiceUrgencyClass, daysSince, STATUS_OPTIONS, SERVICE_STATUS_OPTIONS, COMBINED_STATUS_OPTIONS, isInProgress, isCompletedOrNoInterest, isCriticalContract, isContractExpired } from "../utils/helpers";
import { StatusBadge } from "./common/StatusBadge";
import { Tooltip } from "./common/Tooltip";

function ContractRow({ contract, onOpenDrawer, onSetStatusAndAssignee, onSetServiceStatus, currentUser, settings, mode }) {
  const days = daysUntil(contract.Ende);
  const serviceDays = daysSince(contract.Start);
  const followUpDays = daysUntil(contract.FollowUpDate);
  const leasingClass = getLeasingUrgencyClass(days, settings);
  const serviceClass = getServiceUrgencyClass(serviceDays, settings);
  
  // NEU: Hervorhebung für 60 Tage vor Leasingbeginn
  const daysBeforeStart = daysUntil(contract.Start) * -1; // Tage seit Start
  const isPreServiceWindow = daysBeforeStart >= -60 && daysBeforeStart < 0; // 60 Tage vor Start bis Startdatum
  const preServiceClass = isPreServiceWindow ? "urgency-yellow" : "";

  let rowHighlight = "";
  if (mode === "leasing") {
    rowHighlight = leasingClass.replace("badge-", "urgency-");
  } else if (mode === "service") {
    rowHighlight = `${serviceClass.replace("badge-", "urgency-")} ${preServiceClass}`;
  } else if (mode === "followup") {
    rowHighlight = followUpDays != null && followUpDays <= 0 ? "urgency-critical" : "urgency-high";
  }

  const handleStatusChange = (newStatus) => {
    // Prüfe, ob es ein Service-Status ist
    const isServiceStatus = SERVICE_STATUS_OPTIONS.some(s => s.key === newStatus);
    const isNormalStatus = STATUS_OPTIONS.some(s => s.key === newStatus);
    
    if (mode === "service") {
      // Im Service-Modus: Wenn es ein Service-Status ist, speichere als ServiceStatus
      // Wenn es ein normaler Status ist, speichere als Status
      if (isServiceStatus) {
        onSetServiceStatus?.(contract.OrderID, newStatus, currentUser);
      } else if (isNormalStatus) {
        onSetStatusAndAssignee(contract.OrderID, newStatus, currentUser);
      }
    } else {
      // Im Leasing-Modus: Wenn es ein normaler Status ist, speichere als Status
      // Wenn es ein Service-Status ist, speichere als ServiceStatus
      if (isNormalStatus) {
        onSetStatusAndAssignee(contract.OrderID, newStatus, currentUser);
      } else if (isServiceStatus) {
        onSetServiceStatus?.(contract.OrderID, newStatus, currentUser);
      }
    }
  };

  // Zeige den Status basierend auf dem Modus, aber prüfe auch den anderen Status
  const displayedStatus =
    mode === "service"
      ? contract.ServiceStatus || contract.Status || "Nicht kontaktiert"
      : contract.Status || contract.ServiceStatus || "Nicht kontaktiert";

  return (
    <tr 
      key={contract.OrderID} 
      className={rowHighlight}
      onClick={(e) => {
        // Verhindere Reload wenn auf Zeile geklickt wird
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <td>
        <div className="font-semibold">{contract.Kunde}</div>
        <div className="text-xs text-muted">
          {contract.Ort} · {contract.PLZ}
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
      {mode === "leasing" ? (
        <>
          <td>{new Date(contract.Ende).toLocaleDateString("de-DE")}</td>
          <td>
            <Tooltip text="Tage bis Leasingende">
              <span className={`badge ${leasingClass}`}>{days} Tage</span>
            </Tooltip>
          </td>
        </>
      ) : mode === "service" ? (
        <>
          <td>{new Date(contract.Start).toLocaleDateString("de-DE")}</td>
          <td>
            <Tooltip
              text={`Tage seit Leasingbeginn: ${serviceDays}. Nächster Service fällig nach ${settings?.serviceDays?.inspection ?? 100} Tagen oder 60-80 Tagen nach Start.`}
            >
              <span className={`badge ${serviceClass}`}>{serviceDays} Tage</span>
            </Tooltip>
            {contract.LetzteInspektion && daysSince(contract.LetzteInspektion) > 365 && (
              <Tooltip text={`Inspektion überfällig (letzte Inspektion: ${new Date(contract.LetzteInspektion).toLocaleDateString("de-DE")})`}>
                <span className="badge badge-red" style={{ marginLeft: "4px" }}>
                  ⚠️
                </span>
              </Tooltip>
            )}
          </td>
        </>
      ) : (
        <>
          <td>{contract.FollowUpDate ? new Date(contract.FollowUpDate).toLocaleDateString("de-DE") : "—"}</td>
          <td>
            <Tooltip text="Verträge, die seit mindestens 14 Tagen auf Rückmeldung warten">
              <span className={`badge ${followUpDays != null && followUpDays <= 0 ? "badge-red" : "badge-orange"}`}>
                {followUpDays == null
                  ? "Keine Wiedervorlage"
                  : followUpDays < 0
                    ? `${Math.abs(followUpDays)} Tage überfällig`
                    : followUpDays === 0
                      ? "Heute fällig"
                      : `${followUpDays} Tage`}
              </span>
            </Tooltip>
          </td>
        </>
      )}
      <td>
        <StatusBadge value={displayedStatus} />
      </td>
      <td>
        <select
          className="select select-sm"
          value={displayedStatus}
          onChange={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleStatusChange(e.target.value, e);
          }}
          onClick={(e) => {
            e.stopPropagation();
          }}
          onMouseDown={(e) => {
            e.stopPropagation();
          }}
        >
          {/* Zeige kombinierte Liste mit allen Status-Optionen */}
          {COMBINED_STATUS_OPTIONS.map((s) => (
            <option key={s.key} value={s.key}>{s.key}</option>
          ))}
        </select>
      </td>
      <td>
        <div style={{ display: 'flex', gap: '4px', position: 'relative', zIndex: 1 }}>
          <button 
            className="btn btn-sm btn-ghost" 
            onClick={(e) => {
              e.stopPropagation();
              onOpenDrawer(contract, mode);
            }} 
            title="Notiz hinzufügen"
          >
            📝
          </button>
          <a 
            href={`mailto:${contract.Email}`} 
            className="btn btn-sm btn-ghost" 
            title="E-Mail senden"
            onClick={(e) => e.stopPropagation()}
          >📧</a>
          <a 
            href={`tel:${contract.Telefon}`} 
            className="btn btn-sm btn-ghost" 
            title="Anrufen"
            onClick={(e) => e.stopPropagation()}
          >📞</a>
          <button 
            className="btn btn-sm btn-primary" 
            onClick={(e) => {
              e.stopPropagation();
              onOpenDrawer(contract, mode);
            }}
          >
            Workflow öffnen
          </button>
        </div>
      </td>
    </tr>
  );
}

export function WorkQueueTab({ contracts, currentUser, onOpenDrawer, onSetStatusAndAssignee, onSetServiceStatus, settings, filter, onFilterChange, initialMode, onModeSet, isAdmin }) {
  const [mode, setMode] = useState(initialMode || "leasing"); // 'leasing' | 'service' | 'followup'
  
  const orange = settings?.leasingDays?.orange ?? 120;

  // WICHTIG: Alle Benutzer sehen IMMER alle Verträge (keine Filterung nach Mitarbeiter)
  // Dies stellt sicher, dass alle Benutzer die gleiche Anzahl von Verträgen sehen
  const visibleContracts = useMemo(() => {
    // Sicherstellen, dass contracts ein Array ist
    if (!contracts || !Array.isArray(contracts)) {
      return [];
    }
    // Alle Benutzer sehen alle Verträge - keine Filterung
    return contracts;
  }, [contracts]);

  // Wenn initialMode gesetzt ist, setze Mode entsprechend
  useEffect(() => {
    if (initialMode) {
      setMode(initialMode);
      // Mode zurücksetzen nach dem Setzen
      if (onModeSet) {
        setTimeout(() => onModeSet(null), 100);
      }
    }
  }, [initialMode, onModeSet]);

  // Wenn Filter gesetzt ist, setze Mode entsprechend
  useEffect(() => {
    if (filter === "critical") {
      setMode("leasing");
      // Filter NICHT zurücksetzen - bleibt aktiv für die Anzeige
    }
  }, [filter]);

  const isServiceStatusActive = (status) => !!status && status !== "Nicht kontaktiert";
  const isServiceStatusInProgress = (status) => {
    const inProgressStatuses = ["Inspektion geplant", "Kleinreparatur geplant", "Großreparatur geplant", "In Bearbeitung", "Wartet auf Teile"];
    return !!status && inProgressStatuses.includes(status);
  };
  // NEUE Logik: Prüft, ob ein Status ein Verkaufs-Status ist
  // Einfach und direkt: Nur die expliziten Verkaufs-Status
  const isSalesStatus = (status) => {
    if (!status) return false;
    const s = String(status).trim();
    if (s === "") return false;
    
    // Explizite Liste der erlaubten Verkaufs-Status
    const allowedStatuses = [
      "Angerufen – Rückruf geplant",
      "Beratungstermin vereinbart", 
      "Beratung durchgeführt",
      "Angebot geschickt",
      "In Bearbeitung"
    ];
    
    return allowedStatuses.includes(s);
  };

  const workQueue = useMemo(() => {
    try {
      // Sicherstellen, dass visibleContracts ein Array ist
      if (!visibleContracts || !Array.isArray(visibleContracts)) {
        return [];
      }
      
      if (mode === "leasing") {
        // Wenn Filter "critical" aktiv ist, zeige nur kritische Verträge
        // ABER: Auch hier sollten Verträge "In Bearbeitung" ausgeschlossen werden
        // UND: "Abgeschlossen" und "Angerufen – kein Interesse" komplett rausfiltern
        if (filter === "critical") {
          return visibleContracts
            .filter((c) => {
              try {
                if (isCompletedOrNoInterest(c.Status)) return false;
                const isCritical = isCriticalContract(c.Ende);
                if (isContractExpired(c.Ende, 30)) return false;
                const isNotInProgress = !isInProgress(c.Status);
                return isCritical && isNotInProgress;
              } catch (error) {
                console.error('Fehler beim Filtern von Vertrag:', c, error);
                return false;
              }
            })
            .sort((a, b) => {
              try {
                const daysA = daysUntil(a.Ende) ?? 999;
                const daysB = daysUntil(b.Ende) ?? 999;
                return daysA - daysB;
              } catch (error) {
                console.error('Fehler beim Sortieren:', a, b, error);
                return 0;
              }
            });
        }

        if (filter === "sales_active") {
          // NEUE Logik: Verkauf Bearbeitung - Einfach und klar (wie Dashboard)
          return visibleContracts
            .filter((c) => {
              try {
                // 1. Muss ein Status haben (nicht leer, nicht "Nicht kontaktiert")
                const status = String(c.Status || "").trim();
                if (!status || status === "" || status === "Nicht kontaktiert") {
                  return false;
                }
                
                // 2. Muss ein erlaubter Verkaufs-Status sein
                if (!isSalesStatus(status)) {
                  return false;
                }
                
                // 3. Nicht "Abgeschlossen" oder "Angerufen – kein Interesse"
                if (status === "Abgeschlossen" || status === "Angerufen – kein Interesse") {
                  return false;
                }
                
                // 4. Nur aktive Verträge (Ende muss in der Zukunft sein)
                const daysUntilEnd = daysUntil(c.Ende);
                if (daysUntilEnd == null || daysUntilEnd <= 0) {
                  return false;
                }
                
                // 5. Kein aktiver Service-Status (wenn ServiceStatus gesetzt ist und nicht "Nicht kontaktiert" oder "Abgeschlossen")
                const serviceStatus = String(c.ServiceStatus || "").trim();
                if (serviceStatus && serviceStatus !== "" && serviceStatus !== "Nicht kontaktiert" && serviceStatus !== "Abgeschlossen") {
                  return false;
                }
                
                return true;
              } catch (error) {
                console.error('Fehler beim Filtern sales_active:', c, error);
                return false;
              }
            })
            .sort((a, b) => {
              try {
                const daysA = daysUntil(a.Ende) ?? 999;
                const daysB = daysUntil(b.Ende) ?? 999;
                return daysA - daysB;
              } catch (error) {
                console.error('Fehler beim Sortieren sales_active:', a, b, error);
                return 0;
              }
            });
        }

        if (filter === "with_status") {
          // Nur bestimmte Verkaufs-Status
          return visibleContracts
            .filter((c) => {
              try {
                const status = String(c.Status || "").trim();
                if (!status || status === "") return false;
                
                // Nur diese spezifischen Status erlauben
                const allowedStatuses = [
                  "Angerufen – kein Interesse",
                  "Angebot geschickt",
                  "Angerufen – Rückruf geplant",
                  "Beratung durchgeführt",
                  "Beratungstermin vereinbart"
                ];
                
                const isAllowed = allowedStatuses.includes(status);
                
                // Debug: Zeige warum Vertrag angezeigt wird (nur für Tim Gubbels)
                if (c.OrderID === "LAU-1995514" || (c.Kunde && c.Kunde.includes("Tim Gubbels"))) {
                  console.log(`[WorkQueue] Vertrag ${c.OrderID} (${c.Kunde}): Status="${status}", erlaubt=${isAllowed}, erlaubte Status:`, allowedStatuses);
                }
                
                return isAllowed;
              } catch (error) {
                console.error('Fehler beim Filtern with_status:', c, error);
                return false;
              }
            })
            .sort((a, b) => {
              try {
                // Sortiere nach Status, dann nach Ende-Datum
                const statusA = String(a.Status || "").trim();
                const statusB = String(b.Status || "").trim();
                if (statusA !== statusB) {
                  return statusA.localeCompare(statusB, "de");
                }
                const daysA = daysUntil(a.Ende) ?? 999;
                const daysB = daysUntil(b.Ende) ?? 999;
                return daysA - daysB;
              } catch (error) {
                console.error('Fehler beim Sortieren with_status:', a, b, error);
                return 0;
              }
            });
        }
        
        // Standard: Leasingende 0–orange Tage (ohne überfällig), nur nicht-in-progress
        return visibleContracts
          .filter((c) => {
            try {
              if (isCompletedOrNoInterest(c.Status)) return false;
              const meetsDateCriteria = isDueWithin(c.Ende, orange, { includeOverdue: false });
              const isNotInProgress = !isInProgress(c.Status);
              return meetsDateCriteria && isNotInProgress;
            } catch (error) {
              console.error('Fehler beim Filtern von Vertrag:', c, error);
              return false;
            }
          })
          .sort((a, b) => {
            try {
              const daysA = daysUntil(a.Ende) ?? 999;
              const daysB = daysUntil(b.Ende) ?? 999;
              return daysA - daysB;
            } catch (error) {
              console.error('Fehler beim Sortieren:', a, b, error);
              return 0;
            }
          });
      } else if (mode === "service") {
	    // Service: Nach Leasingjahren berechnet
	    // 1. Service-Jahr: 300-360 Tage nach Leasingbeginn
	    // 2. Service-Jahr: 360-610 Tage nach Leasingbeginn (360 + 250)
	    // 3. Service-Jahr und darüber: NICHT in Service-Liste (fällt unter Leasingende)
	    // Filter: Nur aktive Verträge (Ende > heute)
	    // Sortierung: Nach Startdatum (neueste zuerst)
	    const firstServiceYearMin = 300; // 1. Service-Jahr beginnt nach 300 Tagen
	    const firstServiceYearMax = 360; // 1. Service-Jahr endet nach 360 Tagen (1 Jahr)
	    const secondServiceYearMin = 360; // 2. Service-Jahr beginnt nach 360 Tagen
	    const secondServiceYearMax = 610; // 2. Service-Jahr endet nach 610 Tagen (360 + 250)
	    
	    return visibleContracts
	      .filter((c) => {
	        try {
	          // Filter 1: "Abgeschlossen" und "Angerufen – kein Interesse" komplett rausfiltern
	          if (isCompletedOrNoInterest(c.Status)) {
	            return false;
	          }
	          
	          // Filter 2: Nur aktive Verträge (Ende > heute) - KEINE abgeschlossenen Verträge
	          const daysUntilEnd = daysUntil(c.Ende);
	          if (daysUntilEnd == null || daysUntilEnd <= 0) {
	            return false; // Vertrag ist bereits abgelaufen/beendet oder endet heute
	          }
	          
	          // Filter 3: Vertrag muss im 1. oder 2. Service-Jahr sein
	          // 1. Service-Jahr: 300-360 Tage
	          // 2. Service-Jahr: 360-610 Tage
	          // 3. Service-Jahr und darüber: NICHT anzeigen
	          const daysSinceStart = daysSince(c.Start);
	          if (daysSinceStart == null) {
	            return false;
	          }
	          
	          // Prüfe ob Vertrag im 1. oder 2. Service-Jahr ist
	          const isInFirstServiceYear = daysSinceStart >= firstServiceYearMin && daysSinceStart < firstServiceYearMax;
	          const isInSecondServiceYear = daysSinceStart >= secondServiceYearMin && daysSinceStart < secondServiceYearMax;
	          
	          if (!isInFirstServiceYear && !isInSecondServiceYear) {
	            return false; // Vertrag ist nicht im 1. oder 2. Service-Jahr
	          }
	          
	          // Filter 4: Verträge, die bereits aktiv bearbeitet werden, ausblenden
	          if (isServiceStatusActive(c.ServiceStatus)) {
	            return false;
	          }
	          
	          // Filter 5: ENTFERNT - Alle Benutzer sehen alle Service-Verträge
	          // KEINE Filterung nach Mitarbeiter
	          return true;
	        } catch (error) {
	          console.error('Fehler beim Filtern von Service-Vertrag:', c, error);
	          return false;
	        }
	      })
	      .sort((a, b) => {
	        try {
	          // Sortierung: Neueste Verträge zuerst (nach Startdatum absteigend)
	          // Verträge mit neuerem Startdatum erscheinen oben in der Liste
	          const startA = a.Start ? new Date(a.Start).getTime() : 0;
	          const startB = b.Start ? new Date(b.Start).getTime() : 0;
	          
	          // Absteigend sortieren (neueste zuerst)
	          if (startA && startB) {
	            return startB - startA; // Größeres Datum (neuer) zuerst
	          }
	          
	          // Wenn nur eines vorhanden ist, setze es nach vorne
	          if (startA && !startB) return -1;
	          if (!startA && startB) return 1;
	          
	          // Beide haben kein Startdatum, sortiere nach OrderID (neueste zuerst)
	          return (b.OrderID || "").localeCompare(a.OrderID || "");
	        } catch (error) {
	          console.error('Fehler beim Sortieren von Service-Verträgen:', a, b, error);
	          return 0;
	        }
      });
    } else if (mode === "service_in_progress") {
      // Service-Bearbeitungsliste: Nur Verträge mit aktivem ServiceStatus
      return visibleContracts
        .filter((c) => {
          try {
            // Filter 1: "Abgeschlossen" und "Angerufen – kein Interesse" komplett rausfiltern
            if (isCompletedOrNoInterest(c.Status)) {
              return false;
            }
            
            // Filter 2: Nur aktive Verträge (Ende > heute)
            const daysUntilEnd = daysUntil(c.Ende);
            if (daysUntilEnd == null || daysUntilEnd <= 0) {
              return false;
            }
            
            // Filter 3: Nur Verträge mit aktivem ServiceStatus (in Bearbeitung)
            if (!isServiceStatusInProgress(c.ServiceStatus)) {
              return false;
            }
            
            // Filter 4: ENTFERNT - Alle Benutzer sehen alle Service-Verträge
            // KEINE Filterung nach Mitarbeiter
            return true;
          } catch (error) {
            console.error('Fehler beim Filtern von Service-Bearbeitungsliste:', c, error);
            return false;
          }
        })
        .sort((a, b) => {
          try {
            // Sortierung: Nach ServiceStatus-Priorität, dann nach Startdatum
            const statusPriority = {
              "In Bearbeitung": 1,
              "Wartet auf Teile": 2,
              "Inspektion geplant": 3,
              "Kleinreparatur geplant": 4,
              "Großreparatur geplant": 5,
            };
            const priorityA = statusPriority[a.ServiceStatus] || 99;
            const priorityB = statusPriority[b.ServiceStatus] || 99;
            
            if (priorityA !== priorityB) {
              return priorityA - priorityB;
            }
            
            // Bei gleicher Priorität: Neueste zuerst
            const startA = a.Start ? new Date(a.Start).getTime() : 0;
            const startB = b.Start ? new Date(b.Start).getTime() : 0;
            return startB - startA;
          } catch (error) {
            console.error('Fehler beim Sortieren der Service-Bearbeitungsliste:', a, b, error);
            return 0;
          }
        });
    } else if (mode === "followup") {
      return visibleContracts
        .filter((c) => {
          try {
            if (!isInProgress(c.Status)) {
              return false;
            }
            if (!c.FollowUpDate) {
              return false;
            }
            const daysUntilFollowUp = daysUntil(c.FollowUpDate);
            return daysUntilFollowUp != null && daysUntilFollowUp <= 0;
          } catch (error) {
            console.error("Fehler beim Filtern für Wiedervorlage:", c, error);
            return false;
          }
        })
        .sort((a, b) => {
          try {
            const daysA = daysUntil(a.FollowUpDate) ?? 999;
            const daysB = daysUntil(b.FollowUpDate) ?? 999;
            return daysA - daysB;
          } catch (error) {
            console.error("Fehler beim Sortieren der Wiedervorlage:", a, b, error);
            return 0;
          }
        });
      }
      
      // Fallback: Leeres Array zurückgeben, wenn mode nicht erkannt wird
      return [];
    } catch (error) {
      console.error('Fehler beim Berechnen der WorkQueue:', error);
      return [];
    }
  }, [visibleContracts, mode, orange, settings, filter, currentUser]);

  const kpiLabel = useMemo(() => {
    if (mode === "leasing") {
      if (filter === "critical") {
        return "Kritische Verträge (bis 30 Tage nach Leasingende)";
      }
      if (filter === "with_status") {
        return "Verkauf Bearbeitung";
      }
      return `Arbeitsliste Leasingende (0–${orange} Tage)`;
    }
    if (mode === "service") {
      return "Arbeitsliste Service (fällige Inspektionen)";
    }
    if (mode === "service_in_progress") {
      return "Service-Bearbeitungsliste (in Bearbeitung)";
    }
    return "Wiedervorlage (14 Tage Follow-up)";
  }, [mode, filter, orange]);

  const dateColumnLabel = mode === "leasing" ? "Ende" : mode === "service" || mode === "service_in_progress" ? "Start" : "Wiedervorlage";
  const daysColumnLabel =
    mode === "leasing" ? "Tage bis Ende" : mode === "service" || mode === "service_in_progress" ? "Tage seit Start" : "Fälligkeit";

  return (
    <div className="card">
      <div className="card-header">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{kpiLabel} ({workQueue.length} Verträge)</span>
            <div className="segmented-control">
              <button 
                className={mode === 'leasing' ? 'active' : ''} 
                onClick={() => setMode('leasing')}
              >
                📞 Leasingende
              </button>
              <button 
                className={mode === 'service' ? 'active' : ''} 
                onClick={() => setMode('service')}
              >
                🔧 Service
              </button>
              <button 
                className={mode === 'service_in_progress' ? 'active' : ''} 
                onClick={() => setMode('service_in_progress')}
              >
                ⚙️ Service in Bearbeitung
              </button>
              <button 
                className={mode === 'followup' ? 'active' : ''} 
                onClick={() => setMode('followup')}
              >
                ⏰ Wiedervorlage
              </button>
            </div>
          </div>
          <span className="text-xs text-muted">
            {mode === 'leasing' 
              ? `Verträge, die in den nächsten ${orange} Tagen auslaufen – für Verkaufsgespräche`
              : mode === 'service'
                ? 'Verträge mit fälliger Inspektion oder Wartung – für Werkstatt-Aktionen'
                : 'Verträge, die seit 14 Tagen aktiv bearbeitet werden – Nachfassen nicht vergessen'}
          </span>
        </div>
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
                <th>{dateColumnLabel}</th>
                <th>{daysColumnLabel}</th>
                <th>Status</th>
                <th>Aktion</th>
                <th>Aktionen</th>
              </tr>
            </thead>
            <tbody>
              {workQueue.map((c) => (
                <ContractRow
                  key={c.OrderID}
                  contract={c}
                  onOpenDrawer={onOpenDrawer}
                  onSetStatusAndAssignee={onSetStatusAndAssignee}
                  onSetServiceStatus={onSetServiceStatus}
                  currentUser={currentUser}
                  settings={settings}
                  mode={mode}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
