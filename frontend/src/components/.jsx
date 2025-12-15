// src/components/ContractDrawer.jsx
import React, { useState, useEffect } from "react";
import { daysUntil, daysSince, getStatusStyle, STATUS_OPTIONS, formatDateTime } from "../utils/helpers";

function StatusBadge({ value }) {
  const s = getStatusStyle(value);
  return (
    <span className="badge" style={{ background: s.bg, color: s.fg }}>
      {s.key}
    </span>
  );
}

export function ContractDrawer({
  contract,
  onClose,
  onUpdateContract,
  onDeleteContract, // NEU
  onSetStatusAndAssignee,
  currentUser,
}) {
  if (!contract) return null;

  const [beratungstermin, setBeratungstermin] = useState(contract.BeratungsterminDatum);
  const [serviceTermin, setServiceTermin] = useState(contract.ServiceTermin);
  const [aufwand, setAufwand] = useState(contract.GeschaetzterAufwand || "");
  const [kosten, setKosten] = useState(contract.GeschaetzteKosten || "");
  const [erinnerung, setErinnerung] = useState(contract.BeratungsterminErinnerung || "1_day");


  useEffect(() => {
    setBeratungstermin(contract.BeratungsterminDatum);
    setServiceTermin(contract.ServiceTermin);
    setAufwand(contract.GeschaetzterAufwand || "");
    setKosten(contract.GeschaetzteKosten || "");
    setErinnerung(contract.BeratungsterminErinnerung || "1_day");
  }, [contract.BeratungsterminDatum, contract.ServiceTermin, contract.GeschaetzterAufwand, contract.GeschaetzteKosten, contract.BeratungsterminErinnerung]);

  const [note, setNote] = useState("");
  const [history, setHistory] = useState(contract.Historie || []);

  useEffect(() => {
    setHistory(contract.Historie || []);
  }, [contract.Historie]);

  const [isEditingContact, setIsEditingContact] = useState(false);
  const [editedContact, setEditedContact] = useState({
    Telefon: contract.Telefon || "",
    Email: contract.Email || "",
    Kunde: contract.Kunde || "",
    Ort: contract.Ort || "",
    PLZ: contract.PLZ || "",
  });

  const handleServiceDone = () => {
    const today = new Date().toISOString().split('T')[0];
    
    // 1. Speichere die aktuellen Service-Termin-Daten in der Historie
    let serviceTerminNote = `Service/Inspektion erledigt am ${today}.`;
    if (serviceTermin) {
      serviceTerminNote += `<br />Termin: ${new Date(serviceTermin).toLocaleString("de-DE")}`;
    }
    if (aufwand) {
      serviceTerminNote += `<br />Geschätzter Aufwand: ${aufwand} Std.`;
    }
    if (kosten) {
      serviceTerminNote += `<br />Geschätzte Kosten: ${kosten} €`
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
      LetzteInspektion: today, 
      Historie: newHistory,
      ServiceTermin: null, // Felder zurücksetzen
      GeschaetzterAufwand: "", // Felder zurücksetzen
      GeschaetzteKosten: "", // Felder zurücksetzen
    });
  };

  const handleStatusChange = (newStatus) => {
    onSetStatusAndAssignee(contract.OrderID, newStatus);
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
          </div>
          <button className="btn btn-sm btn-green" onClick={handleServiceDone} style={{ marginRight: '10px' }}>
            Service/Inspektion erledigt (Heute)
          </button>
        <button className="btn btn-ghost" onClick={onClose}>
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
                      <span className="font-semibold">{contract.Kunde}</span>
                    </div>
                    <div className="mb-sm">
                      <span className="text-sm text-muted">Adresse:</span>{" "}
                      {contract.Ort}, {contract.PLZ}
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
                    {contract.Fahrradtyp}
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
                <div>
                  <span className="text-sm text-muted">Leasingrate:</span>{" "}
                  {contract.Leasingrate} €/Monat
                </div>
              </div>
            </div>
          </div>

          {/* Serviceinformationen */}
          <div className="form-group">
            <div className="form-label">Serviceinformationen</div>
            <div className="card">
              <div className="card-content">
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
                {contract.ServiceBudget && (
                  <div className="detail-item">
                    <div className="detail-label">Offenes Service-Budget</div>
                    <div className="detail-value">
                      <span className="badge badge-lime">{contract.ServiceBudget} €</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Status & Mitarbeiter */}
          <div className="form-group">
            <div className="form-label">Status & Mitarbeiter</div>
            <div className="card">
              <div className="card-content">
                <div className="mb-sm">
                  <span className="text-sm text-muted">Aktueller Status:</span>{" "}
                  <StatusBadge value={contract.Status} />
                </div>
                <select
                  className="select mb-sm"
                  value={contract.Status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                >
                  {STATUS_OPTIONS.map((s) => (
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

          {/* Beratungstermin (nur für Verkauf) */}
          <div className="form-group">
            <div className="form-label">📞 Beratungstermin (Verkauf)</div>
            <div className="card">
              <div className="card-content">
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
              </div>
            </div>
          </div>

          {/* Service-Termin (nur für Werkstatt) */}
          <div className="form-group">
            <div className="form-label">🔧 Service-Termin (Werkstatt)</div>
            <div className="card">
              <div className="card-content">
                <div className="mb-sm">
                  <label className="text-sm text-muted" style={{ display: 'block', marginBottom: '4px' }}>Service-Datum & Uhrzeit:</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="date"
                      className="input"
                      value={serviceTermin ? new Date(serviceTermin).toISOString().split('T')[0] : ''}
                      onChange={(e) => {
                        const dateValue = e.target.value;
                        const timeValue = serviceTermin ? new Date(serviceTermin).toISOString().substring(11, 16) : '00:00';
                        const newTermin = dateValue ? new Date(`${dateValue}T${timeValue}:00.000Z`).toISOString() : null;
                        setServiceTermin(newTermin);
                        onUpdateContract(contract.OrderID, { ServiceTermin: newTermin, GeschaetzterAufwand: aufwand, GeschaetzteKosten: kosten });
                      }}
                      style={{ flex: 2 }}
                    />
                    <input
                      type="time"
                      className="input"
                      value={serviceTermin ? new Date(serviceTermin).toISOString().substring(11, 16) : ''}
                      onChange={(e) => {
                        const timeValue = e.target.value;
                        const dateValue = serviceTermin ? new Date(serviceTermin).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
                        const newTermin = timeValue ? new Date(`${dateValue}T${timeValue}:00.000Z`).toISOString() : null;
                        setServiceTermin(newTermin);
                        onUpdateContract(contract.OrderID, { ServiceTermin: newTermin, GeschaetzterAufwand: aufwand, GeschaetzteKosten: kosten });
                      }}
                      style={{ flex: 1 }}
                    />
                  </div>
                </div>
                <div className="mb-sm">
                  <label className="text-sm text-muted" style={{ display: 'block', marginBottom: '4px' }}>Geschätzter Aufwand (Stunden):</label>
                  <input
                    type="number"
                    className="input"
                    value={aufwand}
                    onChange={(e) => {
                      setAufwand(e.target.value);
                      onUpdateContract(contract.OrderID, { GeschaetzterAufwand: e.target.value, ServiceTermin: serviceTermin, GeschaetzteKosten: kosten });
                    }}
                    placeholder="z.B. 2"
                    step="0.5"
                  />
                </div>
                <div className="mb-sm">
                  <label className="text-sm text-muted" style={{ display: 'block', marginBottom: '4px' }}>Geschätzte Kosten (€):</label>
                  <input
                    type="number"
                    className="input"
                    value={kosten}
                    onChange={(e) => {
                      setKosten(e.target.value);
                      onUpdateContract(contract.OrderID, { GeschaetzteKosten: e.target.value, ServiceTermin: serviceTermin, GeschaetzterAufwand: aufwand });
                    }}
                    placeholder="z.B. 150"
                  />
                </div>
                {contract.ServiceTermin && (
                  <div className="text-xs text-muted">
                    Termin: {new Date(contract.ServiceTermin).toLocaleString("de-DE")}
                  </div>
                )}
                <div className="mt-sm">
                  <a href="https://www.etermin.net/Termin-Fahrradwerkstatt" target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-secondary">
                    📅 Termin über eTermin buchen
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Notizen */}
          <div className="form-group">
            <div className="form-label">Notizen</div>
            <div className="card">
              <div className="card-content">
                <textarea
                  className="textarea"
                  rows="4"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Neue Notiz hier eingeben..."
                ></textarea>
                <button className="btn btn-primary mt-sm" onClick={handleNoteSave}>
                  Notiz speichern
                </button>
                <div className="text-xs text-muted mt-sm">
                  Letzte Notiz: {contract.Notizen || "Keine"}
                </div>
              </div>
            </div>
          </div>

          {/* Historie */}
          <div className="form-group">
            <div className="form-label">Historie</div>
            <div className="card">
              <div className="card-content">
                {(contract.Historie || []).map((h, i) => (
                  <div key={i} className="history-item">
                    <div className="history-meta">
                      <span className="text-xs text-muted">
                        {formatDateTime(h.ts)}
                      </span>
                      <span className="text-xs font-semibold">{h.user}</span>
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
                {(contract.Historie || []).length === 0 && (
                  <div className="text-muted text-sm">Keine Historie vorhanden.</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
