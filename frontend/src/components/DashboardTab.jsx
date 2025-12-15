// src/components/DashboardTab.jsx
import React, { useMemo, useState, useEffect } from "react";
import { daysUntil, isDueWithin, daysSince, isInProgress, isCompletedOrNoInterest, isCriticalContract, isContractExpired } from "../utils/helpers";
import { CalendarView } from "./CalendarView";
import { CalendarEventModal } from "./CalendarEventModal";
import { api } from "../utils/api";

export function DashboardTab({ contracts, onOpenWorkQueue, settings, onOpenDrawer, currentUser, isAdmin, onNavigateToContracts, onOpenContracts, onUpdateContract }) {
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [calendarKey, setCalendarKey] = useState(0); // Key zum Neuladen der CalendarView
  const orange = settings?.leasingDays?.orange ?? 120;
  const inspectionInterval = settings?.serviceDays?.inspection ?? 90; // Standard: 90 Tage nach Leasinganfang
  // Prüft, ob ein ServiceStatus aktiv ist (nicht "Nicht kontaktiert" und nicht "Abgeschlossen")
  const isServiceStatusActive = (status) => {
    if (!status || status === "Nicht kontaktiert" || status === "Abgeschlossen") {
      return false;
    }
    return true;
  };

  // WICHTIG: Alle Benutzer sehen IMMER alle Verträge (keine Filterung nach Mitarbeiter)
  // Dies stellt sicher, dass alle Benutzer die gleiche Anzahl von Verträgen sehen
  const visibleContracts = useMemo(() => {
    return contracts; // Alle Verträge für alle Benutzer
  }, [contracts]);

  const stats = useMemo(() => {
    // Leasingende fällig: Nur Verträge, die noch NICHT "In Bearbeitung" sind
    // UND: "Abgeschlossen" und "Angerufen – kein Interesse" komplett rausfiltern
    const dueContracts = visibleContracts.filter((c) => {
      // Filter 1: "Abgeschlossen" und "Angerufen – kein Interesse" komplett rausfiltern
      if (isCompletedOrNoInterest(c.Status)) {
        return false;
      }
      const meetsDateCriteria = isDueWithin(c.Ende, orange, { includeOverdue: false });
      const isNotInProgress = !isInProgress(c.Status); // Nur "Nicht kontaktiert" Verträge
      return meetsDateCriteria && isNotInProgress;
    });
    
    const overdueContracts = visibleContracts.filter((c) => {
      const d = daysUntil(c.Ende);
      return d != null && d < 0;
    });

    // Service: Nach Leasingjahren berechnet
    // 1. Service-Jahr: 300-360 Tage nach Leasingbeginn
    // 2. Service-Jahr: 360-610 Tage nach Leasingbeginn (360 + 250)
    // 3. Service-Jahr und darüber: NICHT in Service-Kachel (fällt unter Leasingende)
    // Filter: Nur aktive Verträge (Ende > heute)
    // UND: "Abgeschlossen" und "Angerufen – kein Interesse" komplett rausfiltern
    const firstServiceYearMin = 300; // 1. Service-Jahr beginnt nach 300 Tagen
    const firstServiceYearMax = 360; // 1. Service-Jahr endet nach 360 Tagen (1 Jahr)
    const secondServiceYearMin = 360; // 2. Service-Jahr beginnt nach 360 Tagen
    const secondServiceYearMax = 610; // 2. Service-Jahr endet nach 610 Tagen (360 + 250)
    
    const serviceContracts = visibleContracts.filter((c) => {
      // Filter 1: "Abgeschlossen" und "Angerufen – kein Interesse" komplett rausfiltern
      if (isCompletedOrNoInterest(c.Status)) {
        return false;
      }
      
      // Filter 2: Nur aktive Verträge (Ende > heute) - KEINE abgeschlossenen Verträge
      const daysUntilEnd = daysUntil(c.Ende);
      if (daysUntilEnd == null || daysUntilEnd <= 0) {
        return false; // Vertrag ist bereits abgelaufen/beendet
      }
      
      // Filter 3: Prüfe zuerst, ob nächster Service fällig ist (>365 Tage seit LetzteInspektion)
      // Wenn ja, zeige Vertrag unabhängig vom ServiceStatus (außer wenn Leasing abgelaufen)
      const daysSinceLastInspection = c.LetzteInspektion ? daysSince(c.LetzteInspektion) : null;
      const isNextServiceDue = daysSinceLastInspection != null && daysSinceLastInspection > 365;
      const isServiceCompleted = c.ServiceStatus === "Abgeschlossen";
      
      // Wenn Service aktiv bearbeitet wird (nicht "Abgeschlossen" und nicht "Nicht kontaktiert"),
      // und nächster Service nicht fällig, ausblenden
      if (!isServiceCompleted && isServiceStatusActive(c.ServiceStatus) && !isNextServiceDue) {
        return false;
      }
      
      // Filter 4: Prüfe ob Service fällig ist
      // Option A: Vertrag ist im 1. oder 2. Service-Jahr (noch keine Inspektion oder erste Inspektion)
      const daysSinceStart = daysSince(c.Start);
      if (daysSinceStart != null) {
        const isInFirstServiceYear = daysSinceStart >= firstServiceYearMin && daysSinceStart < firstServiceYearMax;
        const isInSecondServiceYear = daysSinceStart >= secondServiceYearMin && daysSinceStart < secondServiceYearMax;
        
        if (isInFirstServiceYear || isInSecondServiceYear) {
          // Wenn keine LetzteInspektion vorhanden, ist Service fällig
          if (!c.LetzteInspektion) {
            return true;
          }
          // Wenn LetzteInspektion vorhanden, prüfe ob > 365 Tage her
          const daysSinceLastInspection = daysSince(c.LetzteInspektion);
          if (daysSinceLastInspection != null && daysSinceLastInspection > 365) {
            return true; // Nächster Service fällig (>1 Jahr seit letzter Inspektion)
          }
        }
      }
      
      // Option B: LetzteInspektion > 365 Tage her (unabhängig vom Service-Jahr)
      if (c.LetzteInspektion) {
        const daysSinceLastInspection = daysSince(c.LetzteInspektion);
        if (daysSinceLastInspection != null && daysSinceLastInspection > 365) {
          return true; // Nächster Service fällig (>1 Jahr seit letzter Inspektion)
        }
      }
      
      return false; // Keine der Bedingungen erfüllt
    });

    // Nicht kontaktiert = offene Aufgaben
    const openTasks = visibleContracts.filter(
      (c) => c.Status === "Nicht kontaktiert"
    );

    // In Bearbeitung = Nur Verträge mit ECHTEM aktiven Status
    // WICHTIG: Muss explizit einen aktiven Status haben (nicht "Nicht kontaktiert", nicht leer, nicht "Abgeschlossen")
    const inProgress = visibleContracts.filter((c) => {
      const status = String(c.Status || "").trim();
      
      if (status === "Nicht kontaktiert" || status === "") return false;
      if (status === "Abgeschlossen" || status === "Angerufen – kein Interesse") return false;
      return true;
    });
    
    // Verträge mit Status = Nur bestimmte Verkaufs-Status
    const contractsWithStatus = visibleContracts.filter((c) => {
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
      
      return allowedStatuses.includes(status);
    });
    
    // Debug: Zeige detaillierte Informationen
    console.log(`[Dashboard] "In Bearbeitung" Verträge: ${inProgress.length} von ${visibleContracts.length} Gesamt`);
    if (inProgress.length === 0) {
      // Zeige Status-Verteilung, wenn keine "In Bearbeitung" Verträge gefunden wurden
      const statusCounts = {};
      visibleContracts.forEach(c => {
        const status = c.Status || "Kein Status";
        statusCounts[status] = (statusCounts[status] || 0) + 1;
      });
      console.log(`[Dashboard] Status-Verteilung aller Verträge:`, statusCounts);
    }
    
    // Service in Bearbeitung = Verträge mit ServiceStatus "In Bearbeitung" oder anderen aktiven Service-Status
    // WICHTIG: Nur aktive Verträge (Ende > heute) und nicht "Abgeschlossen" oder "Angerufen – kein Interesse"
    const serviceInProgress = visibleContracts.filter(
      (c) => {
        // Filter 1: "Abgeschlossen" und "Angerufen – kein Interesse" komplett rausfiltern
        if (isCompletedOrNoInterest(c.Status)) {
          return false;
        }
        
        // Filter 2: Nur aktive Verträge (Ende > heute)
        const daysUntilEnd = daysUntil(c.Ende);
        if (daysUntilEnd == null || daysUntilEnd <= 0) {
          return false; // Vertrag ist bereits abgelaufen/beendet
        }
        
        // Filter 3: Nur Verträge mit aktivem ServiceStatus (nicht "Nicht kontaktiert" und nicht "Abgeschlossen")
        const serviceStatus = c.ServiceStatus || "Nicht kontaktiert";
        if (serviceStatus === "Nicht kontaktiert" || serviceStatus === "Abgeschlossen") {
          return false;
        }
        
        const activeServiceStatuses = ["Inspektion geplant", "Kleinreparatur geplant", "Großreparatur geplant", "In Bearbeitung", "Wartet auf Teile"];
        return activeServiceStatuses.includes(serviceStatus);
      }
    );

    // Kritische Verträge: Nur bis 30 Tage NACH Leasingende
    // Verträge, die mehr als 30 Tage nach Ende sind, werden NICHT mehr als kritisch angezeigt
    // ABER: Nur Verträge, die noch NICHT "In Bearbeitung" sind
    // UND: "Abgeschlossen" und "Angerufen – kein Interesse" komplett rausfiltern
    const criticalContracts = visibleContracts.filter((c) => {
      // Filter 1: "Abgeschlossen" und "Angerufen – kein Interesse" komplett rausfiltern
      if (isCompletedOrNoInterest(c.Status)) {
        return false;
      }
      
      // Filter 2: Verträge, die mehr als 30 Tage nach Ende sind, komplett ausfiltern
      if (isContractExpired(c.Ende, 30)) {
        return false;
      }
      
      // Filter 3: Nur kritische Verträge (bis 30 Tage nach Ende)
      const isCritical = isCriticalContract(c.Ende);
      const isNotInProgress = !isInProgress(c.Status); // Nur "Nicht kontaktiert" Verträge
      return isCritical && isNotInProgress;
    });

    // Wiedervorlagen für bearbeitete Leasingverträge (14 Tage Follow-up)
    const followUpContracts = visibleContracts.filter((c) => {
      if (!isInProgress(c.Status)) {
        return false;
      }
      if (!c.FollowUpDate) {
        return false;
      }
      const diff = daysUntil(c.FollowUpDate);
      return diff != null && diff <= 0;
    });

    // Wiedervorlagen für Beratungstermine
    const reminderContracts = visibleContracts.filter((c) => {
      // Filter 1: BeratungsterminDatum und Erinnerung müssen vorhanden sein
      if (!c.BeratungsterminDatum || !c.BeratungsterminErinnerung) {
        return false;
      }
      
      // Filter 2: Abgeschlossene Verträge ausschließen
      if (isCompletedOrNoInterest(c.Status)) {
        return false;
      }
      
      // Filter 3: Termin muss noch in der Zukunft sein (nicht vergangen)
      const terminDate = new Date(c.BeratungsterminDatum);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      terminDate.setHours(0, 0, 0, 0);
      
      if (terminDate < today) {
        return false; // Termin ist bereits vorbei
      }
      
      // Filter 4: Erinnerung muss fällig sein
      return isReminderDue(c.BeratungsterminDatum, c.BeratungsterminErinnerung);
    });

    return {
      due: dueContracts.length,
      overdue: overdueContracts.length,
      service: serviceContracts.length,
      total: visibleContracts.length,
      openTasks: openTasks.length,
      inProgress: inProgress.length,
      serviceInProgress: serviceInProgress.length,
      critical: criticalContracts.length,
      followUps: followUpContracts.length,
      reminders: reminderContracts.length,
      withStatus: contractsWithStatus.length,
    };
  }, [visibleContracts, orange, inspectionInterval, settings]);

  // Top 5 kritische Verträge für schnellen Überblick
  // Nur Verträge bis 30 Tage NACH Leasingende
  // ABER: Nur Verträge, die noch NICHT "In Bearbeitung" sind
  // UND: "Abgeschlossen" und "Angerufen – kein Interesse" komplett rausfiltern
  const topCritical = useMemo(() => {
    return visibleContracts
      .filter((c) => {
        // Filter 1: "Abgeschlossen" und "Angerufen – kein Interesse" komplett rausfiltern
        if (isCompletedOrNoInterest(c.Status)) {
          return false;
        }
        
        // Filter 2: Verträge, die mehr als 30 Tage nach Ende sind, komplett ausfiltern
        if (isContractExpired(c.Ende, 30)) {
          return false;
        }
        
        // Filter 3: Nur kritische Verträge (bis 30 Tage nach Ende)
        const isCritical = isCriticalContract(c.Ende);
        const isNotInProgress = !isInProgress(c.Status); // Nur "Nicht kontaktiert" Verträge
        return isCritical && isNotInProgress;
      })
      .sort((a, b) => {
        const daysA = daysUntil(a.Ende) ?? 999;
        const daysB = daysUntil(b.Ende) ?? 999;
        return daysA - daysB;
      })
      .slice(0, 5);
  }, [visibleContracts]);

  // Reminder-Kachel entfernt -> keine gesonderte Wiedervorlagen-Liste mehr auf dem Dashboard

  return (
    <div className="dashboard-layout">
      {/* Hauptbereich: To-Dos & Kritische Verträge */}
      <section className="dashboard-priority-section">
        <div className="dashboard-section-header">
    <div>
            <h1 className="dashboard-main-title">Offene Aufgaben & Verträge</h1>
            <p className="section-subtitle">
              Übersicht über dringende Aufgaben und kritische Verträge
            </p>
          </div>
        </div>

        {/* To-Do Karten */}
        <div className="todo-grid">
          <div
            className="todo-card todo-card-urgent"
            onClick={() => onOpenWorkQueue("leasing", "critical")}
          >
            <div className="todo-card-header">
              <div className="todo-icon">⚠️</div>
              <div className="todo-label">Kritische Verträge</div>
            </div>
            <div className="todo-value">{stats.critical}</div>
            <div className="todo-description">Bis 30 Tage nach Ende</div>
            <div className="todo-action">→ Arbeitsliste öffnen</div>
        </div>

          <div
            className="todo-card todo-card-primary"
            onClick={() => onOpenWorkQueue("leasing")}
          >
            <div className="todo-card-header">
              <div className="todo-icon">📞</div>
              <div className="todo-label">Leasingende fällig</div>
            </div>
            <div className="todo-value">{stats.due}</div>
            <div className="todo-description">
              Verträge in den nächsten {orange} Tagen – für Verkaufsgespräche
            </div>
            <div className="todo-action">→ Arbeitsliste öffnen</div>
        </div>

          <div
            className="todo-card todo-card-service"
            onClick={() => onOpenWorkQueue("service", null)}
          >
            <div className="todo-card-header">
              <div className="todo-icon">🔧</div>
              <div className="todo-label">Service fällig</div>
            </div>
            <div className="todo-value">{stats.service}</div>
            <div className="todo-description">
              Inspektionen & Wartungen – für Werkstatt-Aktionen
        </div>
            <div className="todo-action">→ Service-Liste öffnen</div>
      </div>

          <div
            className="todo-card todo-card-urgent"
            onClick={() => onOpenWorkQueue("followup", null)}
          >
            <div className="todo-card-header">
              <div className="todo-icon">⏰</div>
              <div className="todo-label">Wiedervorlagen</div>
            </div>
            <div className="todo-value">{stats.followUps}</div>
            <div className="todo-description">
              Verträge seit 14 Tagen in Bearbeitung – nachfassen!
            </div>
            <div className="todo-action">→ Wiedervorlage öffnen</div>
          </div>

          {stats.serviceInProgress > 0 && (
            <div
              className="todo-card"
              onClick={() => onOpenWorkQueue && onOpenWorkQueue("service_in_progress")}
              style={{ cursor: onOpenWorkQueue ? "pointer" : "default" }}
              title="Klicken Sie, um die Service-Bearbeitungsliste zu öffnen"
            >
              <div className="todo-card-header">
                <div className="todo-icon">⚙️</div>
                <div className="todo-label">Service in Bearbeitung</div>
              </div>
              <div className="todo-value">{stats.serviceInProgress}</div>
              <div className="todo-description">
                Service-Verträge mit aktivem Status (Inspektion geplant, Reparatur geplant, In Bearbeitung, etc.)
              </div>
              <div className="todo-action">→ Service-Bearbeitungsliste öffnen</div>
            </div>
          )}

          {/* Verkauf Bearbeitung */}
          <div
            className="todo-card todo-card-primary"
            onClick={() => onOpenWorkQueue("leasing", "with_status")}
            style={{ cursor: onOpenWorkQueue ? "pointer" : "default" }}
            title="Klicken Sie, um alle Verträge mit Verkaufs-Status anzuzeigen"
          >
            <div className="todo-card-header">
              <div className="todo-icon">💼</div>
              <div className="todo-label">Verkauf Bearbeitung</div>
            </div>
            <div className="todo-value">{stats.withStatus}</div>
            <div className="todo-description">
              Verträge mit Verkaufs-Status (Angerufen, Beratung, Angebot, etc.)
            </div>
            <div className="todo-action">→ Verkaufs-Liste öffnen</div>
          </div>

          {/* Gesamt Verträge - zuletzt */}
          <div
            className="todo-card"
            onClick={() => onOpenContracts && onOpenContracts(null)}
            style={{ cursor: onOpenContracts ? "pointer" : "default" }}
            title={isAdmin ? "Klicken Sie, um alle Verträge im System anzuzeigen" : "Klicken Sie, um Ihre Verträge anzuzeigen"}
          >
            <div className="todo-card-header">
              <div className="todo-icon">📊</div>
              <div className="todo-label">Gesamt Verträge</div>
            </div>
            <div className="todo-value">{stats.total}</div>
            <div className="todo-description">
              {isAdmin 
                ? "Alle Leasingverträge im System (Controller-Ansicht)"
                : "Ihre zugewiesenen Verträge und unzugewiesene Verträge"}
            </div>
            <div className="todo-action">→ {isAdmin ? "Alle anzeigen" : "Meine Verträge anzeigen"}</div>
          </div>

        </div>
      </section>

      {/* Schnellzugriff */}
      <section className="dashboard-section">
        <div className="dashboard-section-header">
          <div>
            <h2 className="section-title">Schnellzugriff</h2>
            <p className="section-subtitle">
              Direkter Zugriff auf die wichtigsten Arbeitsbereiche
            </p>
          </div>
        </div>

        <div className="quick-actions-grid">
            <button 
              className="btn btn-primary btn-large" 
            onClick={() => onOpenWorkQueue("leasing")}
            >
              <span className="btn-icon">📞</span>
              <div>
                <div className="btn-title">Arbeitsliste Verkauf</div>
              <div className="btn-subtitle">
                {stats.due} fällige Verträge bearbeiten
              </div>
              </div>
            </button>

            <button 
              className="btn btn-primary btn-large" 
            onClick={() => onOpenWorkQueue("service")}
            >
              <span className="btn-icon">🔧</span>
              <div>
                <div className="btn-title">Arbeitsliste Werkstatt</div>
              <div className="btn-subtitle">
                {stats.service} fällige Services bearbeiten
              </div>
              </div>
            </button>
        </div>
      </section>

      {/* Kalender */}
      <section className="dashboard-section">
        <div className="dashboard-section-header">
          <div>
            <h2 className="section-title">Kalender Verkauf</h2>
            <p className="section-subtitle">
              Übersicht über alle Termine und Beratungen
            </p>
          </div>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => {
              setSelectedDate(new Date());
              setIsEventModalOpen(true);
            }}
          >
            + Neuer Termin
          </button>
        </div>

        <CalendarView
          key={calendarKey}
          onEventClick={(event) => {
            setSelectedEvent(event);
            setIsEventModalOpen(true);
          }}
          onDateClick={(date) => {
            setSelectedDate(date);
            setSelectedEvent(null);
            setIsEventModalOpen(true);
          }}
        />
      </section>

      {/* Kritische Verträge Liste */}
      {topCritical.length > 0 && (
        <section className="dashboard-section">
          <div className="dashboard-section-header">
            <div>
              <h2 className="section-title">Kritische Verträge (Top 5)</h2>
              <p className="section-subtitle">
                Diese Verträge benötigen sofortige Aufmerksamkeit
              </p>
            </div>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => onOpenWorkQueue("leasing", "critical")}
            >
              In Arbeitsliste öffnen
            </button>
            </div>

          <div className="card">
            <div className="card-content card-content-compact">
              <div className="table-wrapper">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Kunde</th>
                      <th>OrderID</th>
                      <th>Ende</th>
                      <th>Tage</th>
                      <th>Status</th>
                      <th>Aktion</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topCritical.map((contract) => {
                      const days = daysUntil(contract.Ende);
                      const isOverdue = days != null && days < 0;
                      return (
                        <tr
                          key={contract.OrderID}
                          className={
                            isOverdue ? "urgency-critical" : "urgency-high"
                          }
                        >
                          <td>
                            <div className="font-semibold">{contract.Kunde}</div>
                            <div className="text-xs text-muted">
                              {contract.Ort} · {contract.PLZ}
                </div>
                          </td>
                          <td>{contract.OrderID}</td>
                          <td>
                            {new Date(contract.Ende).toLocaleDateString("de-DE")}
                          </td>
                          <td>
                            <span
                              className={`badge ${
                                isOverdue
                                  ? "badge-red"
                                  : days != null && days <= 60
                                  ? "badge-orange"
                                  : "badge-yellow"
                              }`}
                            >
                              {isOverdue
                                ? `${Math.abs(days)} Tage überfällig`
                                : `${days} Tage`}
                            </span>
                          </td>
                          <td>{contract.Status || "Nicht kontaktiert"}</td>
                          <td>
                            <button
                              className="btn btn-sm btn-primary"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (onOpenDrawer) onOpenDrawer(contract);
                              }}
                            >
                              Öffnen
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Event Modal */}
      <CalendarEventModal
        isOpen={isEventModalOpen}
        onClose={() => {
          setIsEventModalOpen(false);
          setSelectedEvent(null);
          setSelectedDate(null);
        }}
        event={selectedEvent}
        selectedDate={selectedDate}
        contract={
          selectedEvent?.contract_id 
            ? visibleContracts.find(c => c.OrderID === selectedEvent.contract_id)
            : selectedDate && visibleContracts.length > 0
            ? null // Neuer Termin ohne spezifischen Vertrag
            : null
        }
        onSave={() => {
          // Kalender neu laden durch Key-Änderung
          setCalendarKey(prev => prev + 1);
        }}
      />
    </div>
  );
}
