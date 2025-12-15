import React, { useState, useEffect } from "react";

export function Header({ urgentCount, currentUser, setCurrentUser, onReload, onOpenImport, settings, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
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
  return (
    <div className="header">
      <div className="header-inner">
        <div className="header-brand">
          <div className="logo-badge">BR</div>
          <a href="https://wecycle.de" target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center' }}>
            <img src="/we_cycle_logo.jpg" alt="Wecycle" style={{ height: 40, width: 'auto', marginLeft: 8 }} />
          </a>
          <div className="brand-text">
            <h1>Bike Leasing Radar <span style={{ fontSize: "14px", fontWeight: "normal", color: "#667eea" }}>v{version}</span></h1>
            <div className="subtitle">CRM by Alexander Sosgornik</div>
            <div style={{ fontSize: "11px", color: "var(--color-muted)", marginTop: "2px" }}>
              Weitere Infos: <a href="https://wecycle.de" target="_blank" rel="noreferrer" style={{ color: "var(--color-accent)", textDecoration: "none" }}>wecycle.de</a>
            </div>
          </div>
        </div>
        <div className="header-actions">
          {urgentCount > 0 && (
            <div className="badge badge-red" style={{ marginRight: '10px' }}>
              🔔 {urgentCount} Dringend
            </div>
          )}
          <button className="btn" onClick={onReload}>
            🔄 Neu laden
          </button>
          <div className="header-user" style={{ position: 'relative' }}>
            <button
              className="btn btn-ghost"
              title="Benutzer-Menü"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              👤 {currentUser}
            </button>
            {menuOpen && (
              <div className="card" style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                marginTop: '8px',
                zIndex: 40,
                minWidth: '220px',
                padding: '8px 0',
              }}>
                <div
                  className="dropdown-item"
                  onClick={() => {
                    const subject = `Support Bike Leasing Radar - ${encodeURIComponent(currentUser || "")}`;
                    window.location.href = `mailto:alex@wecycle.de?subject=${subject}`;
                    setMenuOpen(false);
                  }}
                  style={{ padding: '8px 16px', cursor: 'pointer' }}
                >
                  ✉️ Support-Ticket schreiben
                </div>
                <div style={{ borderTop: '1px solid var(--color-border)', margin: '4px 0' }}></div>
                <div
                  className="dropdown-item"
                  onClick={() => { onLogout(); setMenuOpen(false); }}
                  style={{ padding: '8px 16px', cursor: 'pointer', color: "var(--color-danger)", fontWeight: "600" }}
                >
                  🚪 Abmelden
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
