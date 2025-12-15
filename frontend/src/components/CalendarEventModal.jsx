// src/components/CalendarEventModal.jsx
import React, { useState, useEffect } from "react";
import { api } from "../utils/api";

export function CalendarEventModal({ isOpen, onClose, event, contract, selectedDate, onSave }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("10:00");
  const [endDate, setEndDate] = useState("");
  const [endTime, setEndTime] = useState("11:00");
  const [attendees, setAttendees] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      if (event) {
        // Bearbeitungsmodus
        const start = new Date(event.start);
        const end = new Date(event.end);
        setTitle(event.title || "");
        setDescription(event.description || "");
        // Formatiere Datum in lokaler Zeit (nicht UTC)
        const formatLocalDate = (date) => {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
        };
        setStartDate(formatLocalDate(start));
        setStartTime(start.toTimeString().slice(0, 5));
        setEndDate(formatLocalDate(end));
        setEndTime(end.toTimeString().slice(0, 5));
        setAttendees(event.attendees ? event.attendees.join(", ") : "");
      } else if (contract) {
        // Neuer Termin mit Vertrag
        const formatLocalDate = (date) => {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
        };
        
        let defaultDate = formatLocalDate(new Date());
        let defaultStartTime = "10:00";
        let defaultEndTime = "11:00";
        
        if (contract.BeratungsterminDatum) {
          const termDate = new Date(contract.BeratungsterminDatum);
          defaultDate = formatLocalDate(termDate);
          defaultStartTime = termDate.toTimeString().slice(0, 5);
          // Endzeit: 1 Stunde später
          const endDate = new Date(termDate);
          endDate.setHours(endDate.getHours() + 1);
          defaultEndTime = endDate.toTimeString().slice(0, 5);
        }
        
        setTitle(`Beratungstermin: ${contract.Kunde || contract.OrderID}`);
        setDescription(`Beratungstermin für ${contract.Kunde || "Kunde"} - Vertrag ${contract.OrderID}`);
        setStartDate(defaultDate);
        setStartTime(defaultStartTime);
        setEndDate(defaultDate);
        setEndTime(defaultEndTime);
        setAttendees(contract.Email || "");
      } else {
        // Neuer Termin ohne Vertrag - verwende selectedDate falls vorhanden
        const dateToUse = selectedDate || new Date();
        // Formatiere Datum in lokaler Zeit (nicht UTC), um Zeitzonen-Verschiebungen zu vermeiden
        const year = dateToUse.getFullYear();
        const month = String(dateToUse.getMonth() + 1).padStart(2, '0');
        const day = String(dateToUse.getDate()).padStart(2, '0');
        const dateStr = `${year}-${month}-${day}`;
        setTitle("");
        setDescription("");
        setStartDate(dateStr);
        setEndDate(dateStr);
        setAttendees("");
      }
      setError("");
    }
  }, [isOpen, event, contract, selectedDate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Erstelle Datum-Objekte in lokaler Zeitzone
      const startLocal = new Date(`${startDate}T${startTime}`);
      const endLocal = new Date(`${endDate}T${endTime}`);

      if (startLocal >= endLocal) {
        setError("Endzeit muss nach Startzeit liegen");
        setLoading(false);
        return;
      }

      // Sende die Zeit als lokale Zeit (ohne Zeitzone) an das Backend
      // Format: "YYYY-MM-DDTHH:MM:SS" (ohne 'Z' oder Zeitzone-Offset)
      // Das Backend interpretiert sie dann als Europe/Berlin Zeit
      const formatLocalTime = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`;
      };

      const eventData = {
        title,
        description,
        start: formatLocalTime(startLocal),
        end: formatLocalTime(endLocal),
        contract_id: contract?.OrderID,
        customer_name: contract?.Kunde,
        attendees: attendees ? attendees.split(",").map(e => e.trim()).filter(Boolean) : [],
      };

      let createdOrUpdatedEvent = null;
      if (event) {
        // Update
        createdOrUpdatedEvent = await api.updateCalendarEvent(event.id, eventData);
      } else {
        // Create
        createdOrUpdatedEvent = await api.createCalendarEvent(eventData);
      }

      if (onSave) {
        // Übergebe das erstellte/aktualisierte Event an onSave
        onSave(createdOrUpdatedEvent);
      }
      onClose();
    } catch (err) {
      console.error("Fehler beim Speichern des Termins:", err);
      setError(err.message || "Fehler beim Speichern des Termins");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!event || !confirm("Möchten Sie diesen Termin wirklich löschen?")) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      await api.deleteCalendarEvent(event.id);
      if (onSave) {
        onSave();
      }
      onClose();
    } catch (err) {
      console.error("Fehler beim Löschen des Termins:", err);
      setError(err.message || "Fehler beim Löschen des Termins");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{event ? "Termin bearbeiten" : "Neuer Termin"}</h3>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Titel *</label>
            <input
              type="text"
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="z.B. Beratungstermin: Max Muster"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Beschreibung</label>
            <textarea
              className="input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Weitere Details zum Termin..."
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <div className="form-group">
              <label className="form-label">Startdatum *</label>
              <input
                type="date"
                className="input"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Startzeit *</label>
              <input
                type="time"
                className="input"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <div className="form-group">
              <label className="form-label">Enddatum *</label>
              <input
                type="date"
                className="input"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Endzeit *</label>
              <input
                type="time"
                className="input"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Teilnehmer (E-Mail-Adressen, durch Komma getrennt)</label>
            <input
              type="text"
              className="input"
              value={attendees}
              onChange={(e) => setAttendees(e.target.value)}
              placeholder="max@example.com, anna@example.com"
            />
          </div>

          {error && (
            <div style={{
              background: "#fee2e2",
              color: "#991b1b",
              padding: "12px",
              borderRadius: "6px",
              marginBottom: "16px"
            }}>
              {error}
            </div>
          )}

          <div className="modal-footer">
            <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
              {event && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleDelete}
                  disabled={loading}
                >
                  Löschen
                </button>
              )}
              <button
                type="button"
                className="btn"
                onClick={onClose}
                disabled={loading}
              >
                Abbrechen
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
              >
                {loading ? "Speichern..." : "Speichern"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

