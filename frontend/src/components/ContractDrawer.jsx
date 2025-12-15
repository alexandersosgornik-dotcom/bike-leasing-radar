// src/components/ContractDrawer.jsx
import React, { useState, useEffect, useMemo } from "react";
import { daysUntil, daysSince, getStatusStyle, STATUS_OPTIONS, SERVICE_STATUS_OPTIONS, COMBINED_STATUS_OPTIONS, formatDateTime, getCustomerKey } from "../utils/helpers";
import { api } from "../utils/api";
import { CalendarEventModal } from "./CalendarEventModal";

function StatusBadge({ value }) {
  const s = getStatusStyle(value);
  let icon = '';
  let style = { background: s.bg, color: s.fg };

  switch (value) {
    case 'Notiz gespeichert':
      icon = '📝';
      style = { background: '#e0f7fa', color: '#006064' }; // Hellblau/Türkis
      break;
    case 'Beratungstermin aktualisiert':
      icon = '📅';
      style = { background: '#e8eaf6', color: '#3949ab' }; // Hellviolett/Blau
      break;
    case 'Service-Termin aktualisiert':
      icon = '📅';
      style = { background: '#f1f8e9', color: '#33691e' }; // Hellgrün/Dunkelgrün
      break;
    case 'Service/Inspektion erledigt':
      icon = '✅';
      style = { background: '#d4edda', color: '#155724' }; // Hellgrün/Dunkelgrün
      break;
    case 'Kontaktdaten aktualisiert':
      icon = '👤';
      style = { background: '#fff3e0', color: '#e65100' }; // Hellorange/Orange
      break;
    default:
      // Für alle anderen Status (z.B. "Angerufen", "Beratung durchgeführt", "Nicht kontaktiert")
      // wird der Standard-Status-Stil verwendet.
      icon = '';
      return (
        <span className="badge" style={style}>
          {s.key}
        </span>
      );
  }

  return (
    <span className="badge" style={style}>
      {icon} {value}
    </span>
  );
}

export function ContractDrawer({
  contract,
  contracts = [], // Alle Verträge für verwandte Verträge
  onClose,
  onUpdateContract,
  onDeleteContract, // NEU
  onSetStatusAndAssignee,
  onSetServiceStatus,
  onOpenDrawer, // Callback zum Öffnen eines anderen Vertrags
  currentUser,
  mode = "leasing", // "service" oder "leasing"
}) {
  if (!contract) return null;

  const [beratungstermin, setBeratungstermin] = useState(contract.BeratungsterminDatum);
  const [serviceTermin, setServiceTermin] = useState(contract.ServiceTermin);
  const [aufwand, setAufwand] = useState(contract.GeschaetzterAufwand || "");
  const [kosten, setKosten] = useState(contract.GeschaetzteKosten || "");
  const [erinnerung, setErinnerung] = useState(contract.BeratungsterminErinnerung || "1_day");
  // const [serviceInformationen, setServiceInformationen] = useState(contract.ServiceInformationen || ""); // Vorübergehend entfernt
  const [isLocked, setIsLocked] = useState(false);
  const [lockError, setLockError] = useState(null);


  useEffect(() => {
    setBeratungstermin(contract.BeratungsterminDatum);
    setServiceTermin(contract.ServiceTermin);
    setAufwand(contract.GeschaetzterAufwand || "");
    setKosten(contract.GeschaetzteKosten || "");
    setErinnerung(contract.BeratungsterminErinnerung || "1_day");
    // setServiceInformationen(contract.ServiceInformationen || ""); // Vorübergehend entfernt
  }, [contract.BeratungsterminDatum, contract.ServiceTermin, contract.GeschaetzterAufwand, contract.GeschaetzteKosten, contract.BeratungsterminErinnerung]);

  const [note, setNote] = useState("");
  const [history, setHistory] = useState(contract.Historie || []);

  const serviceBudgetValue = (contract.ServiceBudget || "").toString().trim();
  // WICHTIG: ServiceBudget soll IMMER angezeigt werden, auch wenn "Kein Service-Paket"
  const hasServiceBudget = serviceBudgetValue.length > 0;
  const isNoServicePackage = serviceBudgetValue === "Kein Service-Paket" || serviceBudgetValue === "";
  const isInspectionBudget = hasServiceBudget && !isNoServicePackage && serviceBudgetValue.includes("/");

  useEffect(() => {
    setHistory(contract.Historie || []);
  }, [contract.Historie]);

  // WICHTIG: Aktualisiere lokalen Status-State wenn sich contract.Status ändert
  // Dies stellt sicher, dass das Select-Element den neuen Status anzeigt
  useEffect(() => {
    // Dieser useEffect sorgt dafür, dass der Drawer neu gerendert wird,
    // wenn sich der Status im übergeordneten State ändert
  }, [contract.Status]);

  // Finde verwandte Verträge (dieselber Kunde)
  const relatedContracts = useMemo(() => {
    if (!contract || !contracts || contracts.length === 0) return [];
    
    const customerKey = getCustomerKey(contract);
    return contracts.filter(c => {
      // Ausschließen: Aktueller Vertrag
      if (c.OrderID === contract.OrderID) return false;
      
      // Finde Verträge mit demselben Kundenschlüssel
      const otherKey = getCustomerKey(c);
      return otherKey === customerKey;
    }).sort((a, b) => {
      // Sortiere nach Ende-Datum (neueste zuerst)
      const dateA = a.Ende ? new Date(a.Ende).getTime() : 0;
      const dateB = b.Ende ? new Date(b.Ende).getTime() : 0;
      return dateB - dateA;
    });
  }, [contract, contracts]);

  // Automatisches Lock beim Öffnen des Drawers
  useEffect(() => {
    if (!contract || !contract._datasetId) return;

    let isMounted = true;
    const lockDataset = async () => {
      try {
        await api.lockDataset(contract._datasetId);
        if (isMounted) {
          setIsLocked(true);
          setLockError(null);
          console.log(`✓ Dataset ${contract._datasetId} locked by ${currentUser}`);
        }
      } catch (err) {
        if (isMounted) {
          if (err.status === 409) {
            // Bereits von anderem User gesperrt
            const errorMsg = err.data?.detail || err.message || "Datensatz wird bereits von einem anderen Benutzer bearbeitet";
            setLockError(errorMsg);
            setIsLocked(false);
            console.warn(`⚠ Dataset ${contract._datasetId} is locked by another user`);
          } else {
            console.error(`✗ Failed to lock dataset ${contract._datasetId}:`, err);
            setLockError("Fehler beim Sperren des Datensatzes");
            setIsLocked(false);
          }
        }
      }
    };
    lockDataset();

    // Cleanup: Unlock beim Schließen
    return () => {
      isMounted = false;
      if (contract && contract._datasetId) {
        api.unlockDataset(contract._datasetId).catch(err => {
          console.error(`Failed to unlock dataset ${contract._datasetId}:`, err);
        });
      }
    };
  }, [contract?._datasetId, currentUser]);

  const [isEditingContact, setIsEditingContact] = useState(false);
  const [editedContact, setEditedContact] = useState({
    Telefon: contract.Telefon || "",
    Email: contract.Email || "",
    Kunde: contract.Kunde || "",
    Ort: contract.Ort || "",
    PLZ: contract.PLZ || "",
  });

  // Calendar Event Modal State
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);
  const [calendarEvent, setCalendarEvent] = useState(null);
  const [existingCalendarEvent, setExistingCalendarEvent] = useState(null);
  const [loadingCalendarEvent, setLoadingCalendarEvent] = useState(false);

  // Lade Calendar Event beim Öffnen des Drawers
  useEffect(() => {
    const loadCalendarEvent = async () => {
      if (!contract?.OrderID) return;
      
      setLoadingCalendarEvent(true);
      try {
        const events = await api.getCalendarEvents();
        const event = events.find(e => e.contract_id === contract.OrderID);
        setExistingCalendarEvent(event || null);
        
        // Synchronisiere Datum vom Calendar Event zum Workflow, falls vorhanden
        if (event && event.start && !contract.BeratungsterminDatum) {
          const eventDate = new Date(event.start);
          setBeratungstermin(eventDate.toISOString());
          onUpdateContract(contract.OrderID, { 
            BeratungsterminDatum: eventDate.toISOString(),
            BeratungsterminErinnerung: erinnerung 
          });
        }
      } catch (err) {
        console.error("Fehler beim Laden des Calendar Events:", err);
        setExistingCalendarEvent(null);
      } finally {
        setLoadingCalendarEvent(false);
      }
    };
    
    loadCalendarEvent();
  }, [contract?.OrderID]);

  const handleServiceDone = () => {
    // Reduziere die Anzahl offener Inspektionen um 1 (z.B. "3/3" -> "2/3", "2/3" -> "1/3")
    // Format: "offen/gesamt" - bei "3/3" sind 3 offen, bei "0/3" sind 0 offen
    let newServiceBudget = contract.ServiceBudget || "0/3";
    if (typeof newServiceBudget === "string" && newServiceBudget.includes("/")) {
      const [offen, gesamt] = newServiceBudget.split("/").map(n => parseInt(n, 10));
      const newOffen = Math.max(0, offen - 1); // Reduziere um 1, mindestens 0
      newServiceBudget = `${newOffen}/${gesamt}`;
    } else {
      // Fallback: Wenn kein Format erkannt, setze auf 0/3
      newServiceBudget = serviceBudgetValue || "0/3";
    }
    const today = new Date().toISOString().split('T')[0];
    
    // 1. Speichere die aktuellen Service-Termin-Daten in der Historie
    let serviceTerminNote = `Service/Inspektion erledigt am ${today}.`;
    if (serviceTermin) {
      serviceTerminNote += `  
Termin: ${new Date(serviceTermin).toLocaleString("de-DE")}`;
    }
    if (aufwand) {
      serviceTerminNote += `  
Geschätzter Aufwand: ${aufwand} Std.`;
    }
    if (kosten) {
      serviceTerminNote += `  
Geschätzte Kosten: ${kosten} €`
    }

    const newHistoryEntry = {
      ts: new Date().toISOString(),
      user: currentUser,
      status: "Service/Inspektion erledigt",
      note: serviceTerminNote,
    };
    const newHistory = [newHistoryEntry, ...history];
    setHistory(newHistory);

    // 2. Setze die Felder zurück und aktualisiere das LetzteInspektion-Datum
    setServiceTermin(null);
    setAufwand("");
    setKosten("");

    onUpdateContract(contract.OrderID, { 
      Status: "Service/Inspektion erledigt",
      LetzteInspektion: today, 
      Historie: newHistory,
      ServiceBudget: newServiceBudget, // Reduziertes Service Budget (z.B. "3/3" -> "2/3")
      ServiceTermin: null, // Felder zurücksetzen
      GeschaetzterAufwand: "", // Felder zurücksetzen
      GeschaetzteKosten: "", // Felder zurücksetzen
    });

    onSetServiceStatus?.(contract.OrderID, "Abgeschlossen", currentUser);
  };

  const handleServiceDataSave = () => {
    const serviceTerminNote = `Service-Termin-Daten gespeichert. Termin: ${serviceTermin ? new Date(serviceTermin).toLocaleString("de-DE") : 'Nicht gesetzt'}, Aufwand: ${aufwand || 'Nicht gesetzt'} Std., Kosten: ${kosten || 'Nicht gesetzt'} €`;

    const newHistoryEntry = {
      ts: new Date().toISOString(),
      user: currentUser,
      status: "Service-Termin aktualisiert",
      note: serviceTerminNote,
    };
    let newHistory = [newHistoryEntry, ...history];
    let newStatus = contract.Status;

    // Logik: Status auf "In Bearbeitung" setzen, wenn er "Nicht kontaktiert" ist
    if (contract.Status === "Nicht kontaktiert") {
      newStatus = "In Bearbeitung";
      const statusHistoryEntry = {
        ts: new Date().toISOString(),
        user: currentUser,
        status: newStatus,
        note: `Status automatisch geändert von "Nicht kontaktiert" zu "${newStatus}" nach Speichern des Service-Termins.`,
      };
      newHistory = [statusHistoryEntry, ...newHistory];
    }

    setHistory(newHistory);

    // Speichere die aktuellen Werte im Vertrag, ohne die Felder zurückzusetzen
    onUpdateContract(contract.OrderID, { 
      Status: newStatus,
      Historie: newHistory,
      ServiceTermin: serviceTermin,
      GeschaetzterAufwand: aufwand,
      GeschaetzteKosten: kosten,
    });
  };

  const handleBeratungsterminSave = () => {
    const beratungsterminNote = `Beratungstermin gespeichert. Termin: ${beratungstermin ? new Date(beratungstermin).toLocaleString("de-DE") : 'Nicht gesetzt'}, Erinnerung: ${erinnerung}`;

    const newHistoryEntry = {
      ts: new Date().toISOString(),
      user: currentUser,
      status: "Beratungstermin aktualisiert",
      note: beratungsterminNote,
    };
    let newHistory = [newHistoryEntry, ...history];
    let newStatus = contract.Status;

    // Logik: Status auf "In Bearbeitung" setzen, wenn er "Nicht kontaktiert" ist
    if (contract.Status === "Nicht kontaktiert") {
      newStatus = "In Bearbeitung";
      const statusHistoryEntry = {
        ts: new Date().toISOString(),
        user: currentUser,
        status: newStatus,
        note: `Status automatisch geändert von "Nicht kontaktiert" zu "${newStatus}" nach Speichern des Beratungstermins.`,
      };
      newHistory = [statusHistoryEntry, ...newHistory];
    }

    setHistory(newHistory);

    onUpdateContract(contract.OrderID, { 
      Status: newStatus,
      Historie: newHistory,
      BeratungsterminDatum: beratungstermin,
      BeratungsterminErinnerung: erinnerung,
    });
  };

  const handleOpenCalendarEvent = async () => {
    // Verwende das bereits geladene Event oder lade es neu
    if (existingCalendarEvent) {
      setCalendarEvent(existingCalendarEvent);
    } else {
      setCalendarEvent(null);
    }
    setIsCalendarModalOpen(true);
  };

  const handleCalendarEventSaved = async (createdEvent = null) => {
    // Verwende das übergebene Event oder lade es neu
    let event = createdEvent;
    const wasExisting = !!existingCalendarEvent;
    
    // Falls kein Event übergeben wurde, lade es neu
    if (!event) {
      // Warte kurz, damit Google den Event synchronisiert hat
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      try {
        console.log("📅 Lade Calendar Events nach dem Speichern...");
        const events = await api.getCalendarEvents();
        console.log("📅 Gefundene Events:", events.length);
        
        // Suche nach Event mit contract_id
        event = events.find(e => e.contract_id === contract.OrderID);
        
        if (!event && events.length > 0) {
          // Falls nicht gefunden, nimm das neueste Event
          event = events[0];
          console.log("📅 Event nicht mit contract_id gefunden, verwende neuestes Event:", event);
        }
      } catch (err) {
        console.error("Fehler beim Laden der Calendar Events:", err);
      }
    }
    
    const isNew = !wasExisting && !!event;
    
    console.log("📅 Event gefunden:", !!event);
    console.log("📅 War bereits vorhanden:", wasExisting);
    console.log("📅 Ist neu:", isNew);
    
    if (event) {
      setExistingCalendarEvent(event);
      
      // Synchronisiere Datum vom Calendar Event zum Workflow
      if (event.start) {
        const eventDate = new Date(event.start);
        setBeratungstermin(eventDate.toISOString());
        onUpdateContract(contract.OrderID, { 
          BeratungsterminDatum: eventDate.toISOString(),
          BeratungsterminErinnerung: erinnerung 
        });
      }
      
      // Erstelle Historie-Eintrag
      const eventDate = new Date(event.start);
      const eventEnd = event.end ? new Date(event.end) : null;
      const dateStr = eventDate.toLocaleString("de-DE", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
      const endStr = eventEnd ? eventEnd.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : null;
      
      const calendarNote = isNew 
        ? `📅 Termin im Google Calendar erstellt: "${event.title}" am ${dateStr}${endStr ? ` bis ${endStr}` : ''}`
        : `📅 Termin im Google Calendar aktualisiert: "${event.title}" am ${dateStr}${endStr ? ` bis ${endStr}` : ''}`;
      
      const newHistoryEntry = {
        ts: new Date().toISOString(),
        user: currentUser,
        status: "Beratungstermin aktualisiert",
        note: calendarNote,
      };
      
      const newHistory = [newHistoryEntry, ...history];
      setHistory(newHistory);
      
      console.log("📅 Erstelle Historie-Eintrag:", newHistoryEntry);
      
      // Aktualisiere Historie im Backend
      await onUpdateContract(contract.OrderID, { 
        Historie: newHistory 
      });
      
      console.log("📅 Historie erfolgreich aktualisiert");
    } else {
      console.warn("📅 Kein Event gefunden - Historie-Eintrag wird nicht erstellt");
    }
  };

  // Bestimme den angezeigten Status basierend auf mode
  // Zeige den Status basierend auf dem Modus, aber prüfe auch den anderen Status
  const displayedStatus = mode === "service" 
    ? contract.ServiceStatus || contract.Status || "Nicht kontaktiert"
    : contract.Status || contract.ServiceStatus || "Nicht kontaktiert";

  const handleStatusChange = (newStatus) => {
    // Prüfe, ob es ein Service-Status ist
    const isServiceStatus = SERVICE_STATUS_OPTIONS.some(s => s.key === newStatus);
    const isNormalStatus = STATUS_OPTIONS.some(s => s.key === newStatus);
    
    if (mode === "service") {
      // Im Service-Modus: Wenn es ein Service-Status ist, speichere als ServiceStatus
      // Wenn es ein normaler Status ist, speichere als Status
      if (isServiceStatus) {
        const oldServiceStatus = contract.ServiceStatus || "Nicht kontaktiert";
        if (oldServiceStatus === newStatus) return;
        onSetServiceStatus?.(contract.OrderID, newStatus, currentUser);
      } else if (isNormalStatus) {
        const oldStatus = contract.Status;
        if (oldStatus === newStatus) return;
        onSetStatusAndAssignee(contract.OrderID, newStatus, currentUser);
      }
    } else {
      // Im Leasing-Modus: Wenn es ein normaler Status ist, speichere als Status
      // Wenn es ein Service-Status ist, speichere als ServiceStatus
      if (isNormalStatus) {
        const oldStatus = contract.Status;
        if (oldStatus === newStatus) return;
        onSetStatusAndAssignee(contract.OrderID, newStatus, currentUser);
      } else if (isServiceStatus) {
        const oldServiceStatus = contract.ServiceStatus || "Nicht kontaktiert";
        if (oldServiceStatus === newStatus) return;
        onSetServiceStatus?.(contract.OrderID, newStatus, currentUser);
      }
    }
  };

  const handleNoteSave = () => {
    if (note.trim()) {
      const newHistoryEntry = {
        ts: new Date().toISOString(),
        user: currentUser,
        status: "Notiz gespeichert",
        note: note,
      };
      const newHistory = [newHistoryEntry, ...history];
      setHistory(newHistory);
      onUpdateContract(contract.OrderID, {
        Notizen: note,
        Historie: newHistory,
      });
      setNote("");
    }
  };

  const handleContactSave = () => {
    onUpdateContract(contract.OrderID, {
      Telefon: editedContact.Telefon,
      Email: editedContact.Email,
      Kunde: editedContact.Kunde,
      Ort: editedContact.Ort,
      PLZ: editedContact.PLZ,
      Historie: [
        {
          ts: new Date().toISOString(),
          user: currentUser,
          status: "Kontaktdaten aktualisiert",
          note: "Kontaktdaten wurden bearbeitet",
        },
        ...(contract.Historie || []),
      ],
    });
    setIsEditingContact(false);
  };

  const handleContactCancel = () => {
    setEditedContact({
      Telefon: contract.Telefon || "",
      Email: contract.Email || "",
      Kunde: contract.Kunde || "",
      Ort: contract.Ort || "",
      PLZ: contract.PLZ || "",
    });
    setIsEditingContact(false);
  };

  return (
    <>
      <div className="drawer-overlay" onClick={onClose}></div>
      <div className="drawer">
        <div className="drawer-header">
          <div>
            <div className="drawer-title">{contract.Kunde}</div>
            <div className="text-xs text-muted">{contract.OrderID}</div>
            {lockError && (
              <div className="text-xs" style={{ color: "#dc2626", marginTop: "4px", padding: "4px 8px", background: "#fef2f2", borderRadius: "4px" }}>
                ⚠️ {lockError}
              </div>
            )}
            {isLocked && !lockError && (
              <div className="text-xs" style={{ color: "#166534", marginTop: "4px", padding: "4px 8px", background: "#dcfce7", borderRadius: "4px" }}>
                ✓ Datensatz gesperrt - Sie können bearbeiten
              </div>
            )}
          </div>
          <button className="btn btn-sm btn-green" onClick={handleServiceDone} style={{ marginRight: '10px' }}>
            Service/Inspektion erledigt (Heute)
          </button>
        <button className="btn btn-ghost" onClick={async () => {
          // Unlock vor dem Schließen
          if (contract?._datasetId && isLocked) {
            try {
              await api.unlockDataset(contract._datasetId);
            } catch (err) {
              console.error("Failed to unlock on close:", err);
            }
          }
          onClose();
        }}>
          ✕
        </button>
        <button className="btn btn-danger ml-sm" onClick={() => onDeleteContract(contract.OrderID)}>
          🗑️ Datensatz löschen
        </button>
        </div>

        <div className="drawer-content">
          {/* Kundeninformationen */}
          <div className="form-group">
            <div className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Kundeninformationen</span>
              {!isEditingContact && (
                <button className="btn btn-sm btn-ghost" onClick={() => setIsEditingContact(true)}>
                  ✏️ Bearbeiten
                </button>
              )}
            </div>
            <div className="card">
              <div className="card-content">
                <div className="mb-sm">
                  <span className="text-sm text-muted">Kundennummer:</span>{" "}
                  <span className="font-semibold">{contract.Kundennummer}</span>
                </div>
                {!isEditingContact ? (
                  <>
                    <div className="mb-sm">
                      <span className="text-sm text-muted">Name:</span>{" "}
                      <span className="font-semibold">
                        {contract.Kunde || (contract.Vorname && contract.Nachname ? `${contract.Vorname} ${contract.Nachname}` : contract.Vorname || contract.Nachname || "–")}
                      </span>
                    </div>
                    {(contract.Vorname || contract.Nachname) && (
                      <div className="mb-sm">
                        {contract.Vorname && (
                          <>
                            <span className="text-sm text-muted">Vorname:</span>{" "}
                            {contract.Vorname}
                            {contract.Nachname && " "}
                          </>
                        )}
                        {contract.Nachname && (
                          <>
                            <span className="text-sm text-muted">Nachname:</span>{" "}
                            {contract.Nachname}
                          </>
                        )}
                      </div>
                    )}
                    <div className="mb-sm">
                      <span className="text-sm text-muted">Adresse:</span>{" "}
                      {contract.PLZ || contract.Ort ? (
                        <>
                          {contract.PLZ ? `${contract.PLZ}` : ""}
                          {contract.PLZ && contract.Ort ? " " : ""}
                          {contract.Ort || ""}
                        </>
                      ) : (
                        "–"
                      )}
                    </div>
                    <div className="mb-sm">
                      <span className="text-sm text-muted">Telefon:</span>{" "}
                      {contract.Telefon || "–"}
                    </div>
                    <div>
                      <span className="text-sm text-muted">E-Mail:</span>{" "}
                      {contract.Email || "–"}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mb-sm">
                      <label className="text-sm text-muted" style={{ display: 'block', marginBottom: '4px' }}>Name:</label>
                      <input
                        type="text"
                        className="input"
                        value={editedContact.Kunde}
                        onChange={(e) => setEditedContact({ ...editedContact, Kunde: e.target.value })}
                      />
                    </div>
                    <div className="mb-sm" style={{ display: 'flex', gap: '10px' }}>
                      <div style={{ flex: 2 }}>
                        <label className="text-sm text-muted" style={{ display: 'block', marginBottom: '4px' }}>Ort:</label>
                        <input
                          type="text"
                          className="input"
                          value={editedContact.Ort}
                          onChange={(e) => setEditedContact({ ...editedContact, Ort: e.target.value })}
                        />
                      </div>
                      <div style={{ flex: 1 }}>
                        <label className="text-sm text-muted" style={{ display: 'block', marginBottom: '4px' }}>PLZ:</label>
                        <input
                          type="text"
                          className="input"
                          value={editedContact.PLZ}
                          onChange={(e) => setEditedContact({ ...editedContact, PLZ: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="mb-sm">
                      <label className="text-sm text-muted" style={{ display: 'block', marginBottom: '4px' }}>Telefon:</label>
                      <input
                        type="tel"
                        className="input"
                        value={editedContact.Telefon}
                        onChange={(e) => setEditedContact({ ...editedContact, Telefon: e.target.value })}
                        placeholder="z.B. 089-123456"
                      />
                    </div>
                    <div className="mb-sm">
                      <label className="text-sm text-muted" style={{ display: 'block', marginBottom: '4px' }}>E-Mail:</label>
                      <input
                        type="email"
                        className="input"
                        value={editedContact.Email}
                        onChange={(e) => setEditedContact({ ...editedContact, Email: e.target.value })}
                        placeholder="z.B. kunde@example.com"
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                      <button className="btn btn-primary" onClick={handleContactSave}>
                        💾 Speichern
                      </button>
                      <button className="btn btn-ghost" onClick={handleContactCancel}>
                        ✕ Abbrechen
                      </button>
                    </div>
                  </>
                )}
                {contract.Unternehmen && (
                  <div className="mb-sm">
                    <span className="text-sm text-muted">Unternehmen:</span>{" "}
                    <span className="font-semibold">{contract.Unternehmen}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Verwandte Verträge (dieselber Kunde) */}
          {relatedContracts.length > 0 && (
            <div className="form-group">
              <div className="form-label">
                📋 Verwandte Verträge ({relatedContracts.length})
              </div>
              <div className="card">
                <div className="card-content">
                  <div className="text-xs text-muted mb-sm">
                    Dieser Kunde hat {relatedContracts.length} weitere Vertr{relatedContracts.length === 1 ? "ag" : "äge"} im System.
                  </div>
                  <div className="table-wrapper">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>OrderID</th>
                          <th>Produkt</th>
                          <th>Anbieter</th>
                          <th>Start</th>
                          <th>Ende</th>
                          <th>Status</th>
                          <th>Aktion</th>
                        </tr>
                      </thead>
                      <tbody>
                        {relatedContracts.map((relatedContract) => {
                          const isActive = daysUntil(relatedContract.Ende) != null && daysUntil(relatedContract.Ende) > 0;
                          const isExpired = daysUntil(relatedContract.Ende) != null && daysUntil(relatedContract.Ende) < -30;
                          return (
                            <tr 
                              key={relatedContract.OrderID}
                              style={{
                                opacity: isExpired ? 0.6 : 1,
                                background: !isActive ? "#f5f5f5" : undefined
                              }}
                            >
                              <td>{relatedContract.OrderID}</td>
                              <td>
                                <div className="truncate" style={{ maxWidth: "200px" }}>
                                  {relatedContract.Produkt}
                                </div>
                              </td>
                              <td>
                                <span className="badge badge-purple">{relatedContract.Anbieter}</span>
                              </td>
                              <td>
                                {relatedContract.Start 
                                  ? new Date(relatedContract.Start).toLocaleDateString("de-DE")
                                  : "–"}
                              </td>
                              <td>
                                {relatedContract.Ende 
                                  ? new Date(relatedContract.Ende).toLocaleDateString("de-DE")
                                  : "–"}
                                {daysUntil(relatedContract.Ende) != null && (
                                  <div className="text-xs text-muted">
                                    {daysUntil(relatedContract.Ende) > 0 
                                      ? `${daysUntil(relatedContract.Ende)} Tage`
                                      : daysUntil(relatedContract.Ende) >= -30
                                      ? `${Math.abs(daysUntil(relatedContract.Ende))} Tage überfällig`
                                      : "Alter Vertrag"}
                                  </div>
                                )}
                              </td>
                              <td>
                                <StatusBadge value={relatedContract.Status} />
                              </td>
                              <td>
                                {onOpenDrawer && (
                                  <button
                                    className="btn btn-sm btn-primary"
                                    onClick={() => onOpenDrawer(relatedContract, mode)}
                                  >
                                    Öffnen
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Vertragsinformationen */}
          <div className="form-group">
            <div className="form-label">Vertragsinformationen</div>
            <div className="card">
              <div className="card-content">
                <div className="mb-sm">
                  <span className="text-sm text-muted">Produkt:</span>{" "}
                  <span className="font-semibold">{contract.Produkt}</span>
                </div>
                {contract.Marke && (
                  <div className="mb-sm">
                    <span className="text-sm text-muted">Marke:</span>{" "}
                    <span className="font-semibold">{contract.Marke}</span>
                  </div>
                )}
                {contract.Fahrradtyp && (
                  <div className="mb-sm">
                    <span className="text-sm text-muted">Fahrradtyp:</span>{" "}
                    <span className="font-semibold">{contract.Fahrradtyp}</span>
                  </div>
                )}
                {contract.Rahmennummer && (
                  <div className="mb-sm">
                    <span className="text-sm text-muted">Rahmennummer:</span>{" "}
                    <span className="font-mono text-sm">{contract.Rahmennummer}</span>
                  </div>
                )}
                <div className="mb-sm">
                  <span className="text-sm text-muted">Anbieter:</span>{" "}
                  <span className="badge badge-purple">{contract.Anbieter}</span>
                </div>
                <div className="mb-sm">
                  <span className="text-sm text-muted">Start:</span>{" "}
                  {new Date(contract.Start).toLocaleDateString("de-DE")}
                </div>
                <div className="mb-sm">
                  <span className="text-sm text-muted">Ende:</span>{" "}
                  {new Date(contract.Ende).toLocaleDateString("de-DE")}
                </div>
                <div className="mb-sm">
                  <span className="text-sm text-muted">Tage bis Ende:</span>{" "}
                  <span
                    className={`badge ${daysUntil(contract.Ende) <= 90 ? 'badge-red' : daysUntil(contract.Ende) <= 120 ? 'badge-orange' : 'badge-green'}`}
                  >
                    {daysUntil(contract.Ende)} Tage
                  </span>
                </div>
                {/* ServiceBudget NUR bei JobRad anzeigen */}
                {contract.Anbieter && contract.Anbieter.toLowerCase().includes("jobrad") && (
                <div className="mb-sm">
                  <span className="text-sm text-muted">
                    {isInspectionBudget ? "Offene Inspektionen" : isNoServicePackage ? "Service-Paket" : "Servicebudget"}
                  </span>{" "}
                  {isNoServicePackage ? (
                    <span className="badge badge-gray">Kein Service-Paket</span>
                  ) : isInspectionBudget ? (() => {
                    const [offen, gesamt] = serviceBudgetValue.split("/").map((n) => parseInt(n, 10));
                    return (
                      <span
                        className={`badge ${
                          offen === 0 ? "badge-green" : "badge-yellow"
                        }`}
                      >
                        {serviceBudgetValue} ({offen}{" "}
                        {offen === 1 ? "Inspektion" : "Inspektionen"} offen)
                      </span>
                    );
                  })() : (
                    <span className="badge badge-lime">{serviceBudgetValue}</span>
                  )}
                </div>
                )}
              </div>
            </div>
          </div>

          {/* Serviceinformationen */}
          <div className="form-group">
            <div className="form-label">Serviceinformationen</div>
            <div className="card">
              <div className="card-content">
                {/* Service-Jahr Anzeige */}
                {(() => {
                  const daysSinceStart = daysSince(contract.Start);
                  let serviceYear = null;
                  if (daysSinceStart != null) {
                    if (daysSinceStart >= 300 && daysSinceStart < 360) {
                      serviceYear = 1; // 1. Service-Jahr: 300-360 Tage
                    } else if (daysSinceStart >= 360 && daysSinceStart < 610) {
                      serviceYear = 2; // 2. Service-Jahr: 360-610 Tage
                    } else if (daysSinceStart >= 610) {
                      serviceYear = 3; // 3. Service-Jahr: 610+ Tage
                    }
                  }
                  return serviceYear ? (
                    <div className="mb-sm" style={{
                      padding: "8px 12px",
                      background: "#e8f5e9",
                      borderRadius: "6px",
                      border: "1px solid #4caf50"
                    }}>
                      <span className="text-sm font-semibold" style={{ color: "#2e7d32" }}>
                        {serviceYear}. Leasingjahr
                      </span>
                      <span className="text-xs text-muted ml-sm">
                        ({daysSinceStart} Tage seit Leasingbeginn)
                      </span>
                    </div>
                  ) : null;
                })()}

                <div className="detail-item">
                  <div className="detail-label">Letzte Inspektion</div>
                  <div className={`detail-value ${contract.LetzteInspektion && daysSince(contract.LetzteInspektion) > 365 ? 'text-red font-bold' : ''}`}>
                    {contract.LetzteInspektion
                      ? new Date(contract.LetzteInspektion).toLocaleDateString(
                          "de-DE"
                        )
                      : "–"}
                    {contract.LetzteInspektion && daysSince(contract.LetzteInspektion) > 365 && (
                      <span className="text-xs text-red ml-sm">(Überfällig!)</span>
                    )}
                  </div>
                </div>
              <div className="detail-item">
                <div className="detail-label">Service-Status</div>
                <div className="detail-value">
                  {mode === "service" ? (
                    <select
                      className="select"
                      value={contract.ServiceStatus || "Nicht kontaktiert"}
                      onChange={(e) => handleStatusChange(e.target.value)}
                    >
                      {SERVICE_STATUS_OPTIONS.map((s) => (
                        <option key={s.key} value={s.key}>
                          {s.key}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <StatusBadge value={contract.ServiceStatus || "Nicht kontaktiert"} />
                  )}
                </div>
              </div>
                {/* Offene Inspektionen NUR bei JobRad anzeigen */}
                {contract.Anbieter && contract.Anbieter.toLowerCase().includes("jobrad") && isInspectionBudget && (
                    <div className="detail-item">
                      <div className="detail-label">Offene Inspektionen</div>
                      <div className="detail-value">
                      {(() => {
                        const [offen, gesamt] = serviceBudgetValue.split("/").map((n) => parseInt(n, 10));
                        return (
                          <span
                            className={`badge ${
                              offen === 0 ? "badge-green" : "badge-yellow"
                            }`}
                          >
                            {serviceBudgetValue}
                          <span className="ml-xs">
                            ({offen} von {gesamt} {offen === 1 ? "offen" : "offen"})
                          </span>
                        </span>
                  );
                })()}
                    </div>
                  </div>
                )}
                
                {/* Serviceinformationen Textfeld - VORÜBERGEHEND ENTFERNT */}
                {/* <div className="mt-sm">
                  <label className="text-sm text-muted" style={{ display: 'block', marginBottom: '4px' }}>
                    Serviceinformationen (z.B. "Werkstatt Termin buchen für erstes Leasingjahr"):
                  </label>
                  <textarea
                    className="textarea"
                    rows="3"
                    value={serviceInformationen}
                    onChange={(e) => setServiceInformationen(e.target.value)}
                    placeholder="Serviceinformationen eingeben..."
                  ></textarea>
                  <button 
                    className="btn btn-sm btn-primary mt-xs" 
                    onClick={() => {
                      onUpdateContract(contract.OrderID, { ServiceInformationen: serviceInformationen });
                    }}
                  >
                    💾 Serviceinformationen speichern
                  </button>
                </div> */}
              </div>
            </div>
          </div>

          {/* Status & Mitarbeiter */}
          <div className="form-group">
            <div className="form-label">{mode === "service" ? "Service-Status & Mitarbeiter" : "Status & Mitarbeiter"}</div>
            <div className="card">
              <div className="card-content">
                <div className="mb-sm">
                  <span className="text-sm text-muted">Aktueller {mode === "service" ? "Service-" : ""}Status:</span>{" "}
                  <StatusBadge value={displayedStatus} />
                </div>
                <select
                  className="select mb-sm"
                  value={displayedStatus}
                  onChange={(e) => handleStatusChange(e.target.value)}
                >
                  {/* Wenn Workflow offen ist, zeige kombinierte Liste mit allen Status-Optionen */}
                  {COMBINED_STATUS_OPTIONS.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.key}
                    </option>
                  ))}
                </select>
                <div className="mb-sm">
                  <span className="text-sm text-muted">Zugewiesen an:</span>{" "}
                  <span className="font-semibold">{contract.Mitarbeiter || "–"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Notizen */}
          <div className="form-group">
            <div className="form-label" style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600, marginBottom: 'var(--space-md)' }}>
              📝 Verkauf Notizen
            </div>
            <div className="card" style={{ border: '2px solid var(--color-border)', borderRadius: 'var(--radius-lg)' }}>
              <div className="card-content" style={{ padding: 'var(--space-xl)' }}>
                <textarea
                  className="textarea"
                  rows="10"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Neue Notiz hier eingeben... (wird automatisch gespeichert beim Klick auf 'Notiz speichern')"
                  style={{ 
                    width: '100%',
                    minHeight: '250px',
                    padding: 'var(--space-lg)',
                    fontSize: 'var(--font-size-base)',
                    lineHeight: 'var(--line-height-relaxed)',
                    border: '2px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    fontFamily: 'inherit',
                    resize: 'vertical',
                    transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
                    backgroundColor: '#ffffff'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = 'var(--color-accent)';
                    e.target.style.boxShadow = '0 0 0 3px rgba(37, 99, 235, 0.1)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'var(--color-border)';
                    e.target.style.boxShadow = 'none';
                  }}
                ></textarea>
                <button 
                  className="btn btn-primary mt-md" 
                  onClick={handleNoteSave}
                  style={{
                    padding: 'var(--space-md) var(--space-xl)',
                    fontSize: 'var(--font-size-base)',
                    fontWeight: 600,
                    borderRadius: 'var(--radius-md)',
                    boxShadow: 'var(--shadow-sm)'
                  }}
                >
                  💾 Notiz speichern
                </button>
                <div className="text-xs text-muted mt-md" style={{ 
                  padding: 'var(--space-sm)',
                  background: '#f8f9fa',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--color-border)'
                }}>
                  <strong>Letzte Notiz:</strong> {contract.Notizen || "Keine"}
                </div>
              </div>
            </div>
          </div>

          {/* Beratungstermin (nur für Verkauf) */}
          <div className="form-group">
            <div className="form-label">📞 Beratungstermin (Verkauf)</div>
            <div className="card">
              <div className="card-content">
                {loadingCalendarEvent ? (
                  <div className="text-sm text-muted">Lade Kalender-Informationen...</div>
                ) : existingCalendarEvent ? (
                  <>
                    {/* Termin existiert bereits im Google Calendar */}
                    <div className="mb-sm" style={{ 
                      padding: "12px", 
                      background: "#e8f5e9", 
                      borderRadius: "6px",
                      border: "1px solid #4caf50"
                    }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                        <span style={{ fontSize: "18px" }}>✅</span>
                        <span className="text-sm font-semibold" style={{ color: "#2e7d32" }}>
                          Termin im Google Calendar vorhanden
                        </span>
                      </div>
                      <div className="text-sm" style={{ marginBottom: "4px" }}>
                        <strong>Titel:</strong> {existingCalendarEvent.title}
                      </div>
                      <div className="text-sm" style={{ marginBottom: "4px" }}>
                        <strong>Datum & Uhrzeit:</strong>{" "}
                        {new Date(existingCalendarEvent.start).toLocaleString("de-DE", {
                          weekday: "long",
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </div>
                      {existingCalendarEvent.html_link && (
                        <div className="text-xs" style={{ marginTop: "8px" }}>
                          <a 
                            href={existingCalendarEvent.html_link} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            style={{ color: "#1976d2", textDecoration: "underline" }}
                          >
                            🔗 Im Google Calendar öffnen
                          </a>
                        </div>
                      )}
                    </div>
                    
                    {/* Erinnerung (Wiedervorlage) - bleibt immer editierbar */}
                    <div className="mb-sm">
                      <label className="text-sm text-muted" style={{ display: 'block', marginBottom: '4px' }}>
                        Erinnerung (Wiedervorlage):
                      </label>
                      <select
                        className="select"
                        value={erinnerung}
                        onChange={(e) => {
                          setErinnerung(e.target.value);
                          onUpdateContract(contract.OrderID, { BeratungsterminErinnerung: e.target.value });
                        }}
                      >
                        <option value="2_hours">2 Stunden vorher</option>
                        <option value="1_day">1 Tag vorher</option>
                        <option value="2_days">2 Tage vorher</option>
                        <option value="1_week">1 Woche vorher</option>
                      </select>
                      <div className="text-xs text-muted mt-xs">
                        Die Erinnerung dient als Wiedervorlage im Workflow.
                      </div>
                    </div>
                    
                    <div className="mt-sm" style={{ display: "flex", gap: "8px" }}>
                      <button className="btn btn-sm btn-primary" onClick={handleOpenCalendarEvent}>
                        📅 Termin im Calendar bearbeiten
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Kein Termin im Calendar - normale Eingabe */}
                <div className="mb-sm">
                  <label className="text-sm text-muted" style={{ display: 'block', marginBottom: '4px' }}>Termin-Datum & Uhrzeit:</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="date"
                      className="input"
                      value={beratungstermin ? new Date(beratungstermin).toISOString().split('T')[0] : ''}
                      onChange={(e) => {
                        const dateValue = e.target.value;
                        const timeValue = beratungstermin ? new Date(beratungstermin).toISOString().split('T')[1].substring(0, 5) : '00:00';
                        const newTermin = dateValue ? `${dateValue}T${timeValue}:00.000Z` : null;
                        setBeratungstermin(newTermin);
                        onUpdateContract(contract.OrderID, { BeratungsterminDatum: newTermin, BeratungsterminErinnerung: erinnerung });
                      }}
                      style={{ flex: 2 }}
                    />
                    <input
                      type="time"
                      className="input"
                      value={beratungstermin ? new Date(beratungstermin).toISOString().split('T')[1].substring(0, 5) : ''}
                      onChange={(e) => {
                        const timeValue = e.target.value;
                        const dateValue = beratungstermin ? new Date(beratungstermin).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
                        const newTermin = timeValue ? `${dateValue}T${timeValue}:00.000Z` : null;
                        setBeratungstermin(newTermin);
                        onUpdateContract(contract.OrderID, { BeratungsterminDatum: newTermin, BeratungsterminErinnerung: erinnerung });
                      }}
                      style={{ flex: 1 }}
                    />
                  </div>
                </div>
                {contract.BeratungsterminDatum && (
                  <div className="mb-sm">
                    <label className="text-sm text-muted" style={{ display: 'block', marginBottom: '4px' }}>Erinnerung:</label>
                    <select
                      className="select"
                      value={erinnerung}
                      onChange={(e) => {
                        setErinnerung(e.target.value);
                        onUpdateContract(contract.OrderID, { BeratungsterminErinnerung: e.target.value });
                      }}
                    >
                      <option value="2_hours">2 Stunden vorher</option>
                      <option value="1_day">1 Tag vorher</option>
                      <option value="2_days">2 Tage vorher</option>
                      <option value="1_week">1 Woche vorher</option>
                    </select>
                  </div>
                )}
                {contract.BeratungsterminDatum && (
                  <div className="text-xs text-muted">
                    Termin: {new Date(contract.BeratungsterminDatum).toLocaleString("de-DE")}
                  </div>
                )}
                    <div className="mt-sm" style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button className="btn btn-sm btn-primary" onClick={handleBeratungsterminSave}>
                    💾 Termin speichern
                  </button>
                      <button className="btn btn-sm btn-primary" onClick={handleOpenCalendarEvent}>
                        📅 In Google Calendar erstellen
                      </button>
                    </div>
                    <div className="text-xs text-muted mt-xs" style={{ fontStyle: "italic" }}>
                      💡 Tipp: Erstellen Sie den Termin direkt im Google Calendar, dann wird er hier automatisch angezeigt.
                </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Service-Termin Notizen (Werkstatt) */}
          <div className="form-group">
            <div className="form-label" style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600, marginBottom: 'var(--space-md)' }}>
              🔧 Werkstatt-Notizen
            </div>
            <div className="card" style={{ border: '2px solid var(--color-border)', borderRadius: 'var(--radius-lg)' }}>
              <div className="card-content" style={{ padding: 'var(--space-xl)' }}>
                <label className="text-sm text-muted" style={{ display: 'block', marginBottom: 'var(--space-sm)', fontWeight: 500 }}>
                  Notizen für die Werkstatt:
                </label>
                <textarea
                  className="textarea"
                  rows="10"
                  value={contract.Notizen || ""}
                      onChange={(e) => {
                    onUpdateContract(contract.OrderID, { Notizen: e.target.value });
                  }}
                  placeholder="Termin, Aufwand, Kosten, Besonderheiten... (wird automatisch gespeichert)"
                  style={{ 
                    width: '100%',
                    minHeight: '250px',
                    padding: 'var(--space-lg)',
                    fontSize: 'var(--font-size-base)',
                    lineHeight: 'var(--line-height-relaxed)',
                    border: '2px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    fontFamily: 'inherit',
                    resize: 'vertical',
                    transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
                    backgroundColor: '#ffffff'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = 'var(--color-accent)';
                    e.target.style.boxShadow = '0 0 0 3px rgba(37, 99, 235, 0.1)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'var(--color-border)';
                    e.target.style.boxShadow = 'none';
                  }}
                />
                <div className="mt-md" style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 'var(--space-md)', borderTop: '1px solid var(--color-border)' }}>
                  <a 
                    href="https://www.etermin.net/Termin-Fahrradwerkstatt" 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="btn btn-sm btn-secondary"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: 'var(--space-sm) var(--space-lg)',
                      fontSize: 'var(--font-size-base)',
                      fontWeight: 500,
                      borderRadius: 'var(--radius-md)',
                      boxShadow: 'var(--shadow-sm)'
                    }}
                  >
                    📅 Termin über eTermin buchen
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Historie */}
          <div className="form-group">
            <div className="form-label">Historie</div>
            <div className="card">
              <div className="card-content">
                {(history || [] ).map((h, i) => (
                  <div key={i} className="history-item">
                    <div className="history-meta">
                      <span className="text-xs text-muted">
                        {formatDateTime(h.ts)}
                      </span>
                      <span className="text-xs font-semibold" style={{ marginLeft: '8px' }}>({h.user})</span>
                    </div>
                    <div className="history-status">
                      <StatusBadge value={h.status} />
                    </div>
                    {h.note && (
                      <div className="history-note text-sm mt-xs" dangerouslySetInnerHTML={{ __html: h.note }}>
                      </div>
                    )}
                  </div>
                ))}
                {(history || []).length === 0 && (
                  <div className="text-muted text-sm">Keine Historie vorhanden.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Calendar Event Modal */}
      <CalendarEventModal
        isOpen={isCalendarModalOpen}
        onClose={() => {
          setIsCalendarModalOpen(false);
          setCalendarEvent(null);
        }}
        event={calendarEvent}
        contract={contract}
        onSave={handleCalendarEventSaved}
      />
    </>
  );
}
