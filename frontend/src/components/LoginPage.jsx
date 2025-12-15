// src/components/LoginPage.jsx
import React, { useState, useEffect } from "react";
import { api } from "../utils/api";

export function LoginPage({ onLoginSuccess }) {
  const [employeeId, setEmployeeId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState("1.0.0");

  // Lade Version beim Start
  useEffect(() => {
    fetch('/version.json')
      .then(res => res.json())
      .then(data => setVersion(data.version))
      .catch(() => {
        // Fallback: Versuche aus package.json
        fetch('/package.json')
          .then(res => res.json())
          .then(data => setVersion(data.version || "1.0.0"))
          .catch(() => setVersion("1.0.0"));
      });
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    
    if (!employeeId.trim()) {
      setError("Bitte geben Sie eine Mitarbeiter-ID ein");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Die API-Funktion muss in der neuen Version vorhanden sein
      const response = await api.loginSimple(employeeId.trim());
      onLoginSuccess(employeeId.trim(), response.user_name);
    } catch (err) {
      console.error("Login error:", err);
      // Spezifische Fehlermeldungen anzeigen
      if (err.message?.includes("timeout") || err.message?.includes("Backend antwortet nicht")) {
        setError("Backend antwortet nicht. Bitte prüfen Sie, ob das Backend läuft.");
      } else if (err.message?.includes("nicht erreichbar") || err.message?.includes("Failed to fetch")) {
        const apiUrl = err.url || (window.location.origin.includes('172.29.32.1') 
          ? 'http://172.29.32.1:8000' 
          : 'http://localhost:8000');
        
        let detailedError = `Backend nicht erreichbar unter ${apiUrl}.`;
        
        if (err.isCors) {
          detailedError += `\n\nCORS-Fehler: Das Backend blockiert die Anfrage vom Browser.`;
        }
        
        detailedError += `\n\nBitte pruefen Sie:\n`;
        detailedError += `1. Backend laeuft (Backend-Fenster ist offen)\n`;
        detailedError += `2. Backend hoert auf 0.0.0.0:8000 (nicht nur localhost)\n`;
        detailedError += `3. Windows-Firewall blockiert Port 8000 nicht\n`;
        detailedError += `4. Fuehren Sie TEST_BACKEND_CONNECTION.bat aus zum Debugging\n`;
        detailedError += `5. Oeffnen Sie Browser-Konsole (F12) und pruefen Sie den Network-Tab`;
        
        setError(detailedError);
      } else if (err.status === 403 && err.message?.includes("Simple login is disabled")) {
        setError("Vereinfachtes Login ist deaktiviert. Bitte verwenden Sie das Standard-Login mit Passwort.");
      } else if (err.status === 401) {
        setError("Mitarbeiter-ID nicht gefunden. Bitte wenden Sie sich an den Administrator, um einen Zugang zu erhalten.");
      } else {
        setError(err.message || "Login fehlgeschlagen. Bitte versuchen Sie es erneut.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      padding: "20px"
    }}>
      <div style={{
        background: "white",
        borderRadius: "12px",
        boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
        padding: "40px",
        width: "100%",
        maxWidth: "400px"
      }}>
        <div style={{ textAlign: "center", marginBottom: "30px" }}>
          <a href="https://wecycle.de" target="_blank" rel="noreferrer" style={{ display: "inline-block", marginBottom: "12px" }}>
            <img src="/we_cycle_logo.jpg" alt="Wecycle" style={{ height: "48px", width: "auto" }} />
          </a>
          <h1 style={{
            fontSize: "28px",
            fontWeight: "bold",
            color: "#333",
            marginBottom: "4px"
          }}>
            Bike Leasing Radar
          </h1>
          <p style={{ 
            color: "#667eea", 
            fontSize: "14px", 
            fontWeight: "600",
            marginBottom: "8px"
          }}>
            Version {version}
          </p>
          <p style={{ color: "#666", fontSize: "14px" }}>
            Mehrbenutzersystem für Bike-Leasing-Verwaltung
          </p>
          <p style={{ marginTop: "6px", fontSize: "12px" }}>
            Weitere Informationen: <a href="https://wecycle.de" target="_blank" rel="noreferrer" style={{ color: "var(--color-accent)", textDecoration: "none" }}>wecycle.de</a>
          </p>
        </div>

        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: "20px" }}>
            <label style={{
              display: "block",
              marginBottom: "8px",
              fontWeight: "500",
              color: "#333"
            }}>
              Mitarbeiter-ID
            </label>
            <input
              type="text"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              placeholder="Mitarbeiter-ID eingeben"
              disabled={loading}
              className="input" // Verwende die neue CSS-Klasse
              style={{
                // Inline-Styles entfernen, da sie durch die Klasse ersetzt werden
                width: "100%",
                padding: "12px",
                border: "2px solid #e0e0e0",
                borderRadius: "8px",
                fontSize: "16px",
                transition: "border-color 0.3s",
                outline: "none"
              }}
              onFocus={(e) => e.target.style.borderColor = "var(--color-accent)"}
              onBlur={(e) => e.target.style.borderColor = "var(--color-border)"}
            />
          </div>

          {error && (
            <div className="alert alert-danger">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary" // Verwende die neue CSS-Klasse
            style={{
              width: "100%",
              padding: "14px",
              fontSize: "16px",
              fontWeight: "600",
              marginBottom: "16px"
            }}
          >
            {loading ? "Anmeldung läuft..." : "Anmelden"}
          </button>
        </form>

        

        <div className="alert alert-warning" style={{ marginTop: "20px" }}>
          <strong>🔒 Sicherheitshinweis:</strong> Nur vom Administrator angelegte Benutzer können sich anmelden. 
          Bitte wenden Sie sich an den Administrator, um einen Zugang zu erhalten.
        </div>
      </div>
    </div>
  );
}
