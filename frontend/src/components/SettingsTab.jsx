// src/components/SettingsTab.jsx
import React, { useState, useEffect } from "react";

export function SettingsTab({ settings, updateSettings, onOpenImport, onImportEurorad, onImportBusinessBike, onSaveAllContracts }) {
  const [localSettings, setLocalSettings] = useState(settings);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  const handleChange = (category, key, value) => {
    setLocalSettings(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: parseInt(value) || 0,
      }
    }));
  };

  const handleSave = () => {
    updateSettings(localSettings);
    alert("Einstellungen gespeichert!");
  };

  const handleSaveAllContracts = async () => {
    if (!onSaveAllContracts) return;
    
    if (!confirm('Möchten Sie wirklich ALLE Verträge jetzt explizit speichern?\n\nDies synchronisiert alle aktuellen Änderungen mit dem Backend.')) {
      return;
    }

    setIsSaving(true);
    try {
      const result = await onSaveAllContracts();
      if (result.success) {
        alert(`✅ Alle ${result.count} Verträge wurden erfolgreich gespeichert!`);
      } else {
        alert(`❌ Fehler beim Speichern: ${result.error || 'Unbekannter Fehler'}`);
      }
    } catch (err) {
      alert(`❌ Fehler beim Speichern: ${err.message || 'Unbekannter Fehler'}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <span>Einstellungen</span>
        <span className="text-xs text-muted">Konfiguration der Dringlichkeitsstufen</span>
      </div>
      <div className="card-content">
        {/* Leasing Days */}
        <div className="form-group">
          <div className="form-label">Leasing-Dringlichkeit (Tage bis Vertragsende)</div>
          <div className="setting-grid">
            <div className="setting-item">
              <label className="text-red">Rot (Dringend)</label>
              <input
                type="number"
                className="input"
                value={localSettings.leasingDays?.red || 0}
                onChange={(e) => handleChange('leasingDays', 'red', e.target.value)}
              />
              <span className="text-xs text-muted">Tage bis Ende (≤ Wert)</span>
            </div>
            <div className="setting-item">
              <label className="text-orange">Orange (Radar)</label>
              <input
                type="number"
                className="input"
                value={localSettings.leasingDays?.orange || 0}
                onChange={(e) => handleChange('leasingDays', 'orange', e.target.value)}
              />
              <span className="text-xs text-muted">Tage bis Ende (≤ Wert)</span>
            </div>
          </div>
        </div>

        {/* Service Days */}
        <div className="form-group mt-lg">
          <div className="form-label">Service-Dringlichkeit (Tage seit Vertragsstart)</div>
          <div className="setting-grid">
            <div className="setting-item">
              <label className="text-green">Grün (Neu)</label>
              <input
                type="number"
                className="input"
                value={localSettings.serviceDays?.green || 0}
                onChange={(e) => handleChange('serviceDays', 'green', e.target.value)}
              />
              <span className="text-xs text-muted">Tage seit Start (≤ Wert)</span>
            </div>
            <div className="setting-item">
              <label className="text-orange">Orange (Erste Inspektion)</label>
              <input
                type="number"
                className="input"
                value={localSettings.serviceDays?.orange || 0}
                onChange={(e) => handleChange('serviceDays', 'orange', e.target.value)}
              />
              <span className="text-xs text-muted">Tage seit Start (≤ Wert)</span>
            </div>
            <div className="setting-item">
              <label className="text-red">Rot (Service überfällig)</label>
              <input
                type="number"
                className="input"
                value={localSettings.serviceDays?.red || 0}
                onChange={(e) => handleChange('serviceDays', 'red', e.target.value)}
              />
              <span className="text-xs text-muted">Tage seit Start (≤ Wert)</span>
            </div>
          </div>
        </div>

        <button className="btn btn-primary mt-lg" onClick={handleSave}>
          Einstellungen speichern
        </button>

        {/* Alle Verträge speichern */}
        {onSaveAllContracts && (
          <div className="form-group mt-lg" style={{ borderTop: '2px solid var(--color-border)', paddingTop: '24px' }}>
            <div className="form-label" style={{ fontSize: '16px', fontWeight: 'bold' }}>
              💾 Alle Verträge speichern
            </div>
            <div className="text-xs text-muted" style={{ marginBottom: '12px' }}>
              Synchronisiert alle aktuellen Änderungen explizit mit dem Backend. Dies stellt sicher, dass alle Daten gespeichert sind.
            </div>
            <button 
              className="btn btn-primary" 
              onClick={handleSaveAllContracts}
              disabled={isSaving}
              style={{ width: '100%', justifyContent: 'center' }}
            >
              {isSaving ? '⏳ Speichere...' : '💾 Alle Verträge jetzt speichern'}
            </button>
          </div>
        )}

        {/* Admin Import-Bereich */}
        <div className="form-group mt-xl" style={{ borderTop: '2px solid var(--color-border)', paddingTop: '24px', marginTop: '32px' }}>
          <div className="form-label" style={{ fontSize: '18px', fontWeight: 'bold', color: 'var(--color-danger)' }}>
            🔧 Admin-Bereich: Datenimport
          </div>
          <div className="text-xs text-muted" style={{ marginBottom: '16px' }}>
            Hier können Sie Daten manuell importieren. Die automatischen Imports laufen weiterhin beim Login.
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* Manueller Datei-Import */}
            {onOpenImport && (
              <button 
                className="btn btn-primary" 
                onClick={onOpenImport}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                📥 Datei manuell importieren
              </button>
            )}

            {/* Eurorad Import */}
            {onImportEurorad && (
              <button 
                className="btn" 
                onClick={() => {
                  if (confirm('Möchten Sie wirklich alle Eurorad-Daten neu importieren?\n\nDies kann einige Sekunden dauern.')) {
                    onImportEurorad(true);
                  }
                }}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                🔄 Eurorad-Daten importieren
              </button>
            )}

            {/* BusinessBike Import */}
            {onImportBusinessBike && (
              <button 
                className="btn" 
                onClick={() => {
                  if (confirm('Möchten Sie wirklich alle BusinessBike-Daten neu importieren?\n\nDies kann einige Sekunden dauern.\n\nEs werden ~176 aktive Verträge importiert.')) {
                    onImportBusinessBike(true);
                  }
                }}
                style={{ width: '100%', justifyContent: 'center', backgroundColor: '#4CAF50', color: 'white' }}
              >
                🚴 BusinessBike-Daten importieren
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
