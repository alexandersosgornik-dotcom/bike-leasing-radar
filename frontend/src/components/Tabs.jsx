// src/components/Tabs.jsx
import React from "react";

export function Tabs({ activeTab, setActiveTab, isAdmin = false }) {
  // Alle verfügbaren Tabs
  const allTabs = [
    { id: "dashboard", label: "📊 Dashboard", icon: "📊" },
      { id: "workqueue", label: "📋 Arbeitsliste Verkauf", icon: "📋" },
      { id: "contracts", label: "📄 Alle Verträge", icon: "📄", adminOnly: true }, // Nur für Admins sichtbar
    { id: "employees", label: "👥 Mitarbeiter", icon: "👥", adminOnly: true },
    { id: "customers", label: "🏢 Kunden", icon: "🏢", adminOnly: true },
    { id: "reports", label: "📊 Berichte", icon: "📊", adminOnly: true },
    { id: "settings", label: "⚙️ Einstellungen", icon: "⚙️", adminOnly: true },
  ];

  // Filtere Tabs basierend auf Benutzerrolle
  const visibleTabs = isAdmin 
    ? allTabs  // Admin sieht alle Tabs
    : allTabs.filter(tab => !tab.adminOnly);  // Mitarbeiter sehen nur nicht-admin Tabs

  return (
    <div className="tabs-container" style={{
      background: "var(--color-card)",
      borderBottom: "1px solid var(--color-border)",
      padding: "0 var(--space-xl)",
      display: "flex",
      gap: "var(--space-sm)",
      overflowX: "auto"
    }}>
      {visibleTabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => setActiveTab(tab.id)}
          className={`tab-btn ${activeTab === tab.id ? "active" : ""}`}
          style={{
            // Inline-Styles für die Farben, da die CSS-Klasse "active" nur die Akzentfarbe verwendet
            background: activeTab === tab.id 
              ? (isAdmin ? "var(--color-danger)" : "var(--color-accent)")
              : "transparent",
            color: activeTab === tab.id ? "white" : "var(--color-text)",
            border: "none",
            padding: "15px 20px",
            cursor: "pointer",
            fontSize: "var(--font-size-base)",
            fontWeight: activeTab === tab.id ? "600" : "500",
            borderRadius: "8px 8px 0 0",
            transition: "all var(--transition-fast)",
            whiteSpace: "nowrap",
            // Hover-Effekt manuell hinzufügen, da die CSS-Klasse "tab-btn" einen anderen Hover-Effekt hat
            ":hover": {
              background: activeTab !== tab.id ? "var(--color-bg)" : undefined,
            }
          }}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
