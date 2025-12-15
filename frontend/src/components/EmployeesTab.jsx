// src/components/EmployeesTab.jsx
import React, { useState, useEffect } from "react";
import { api } from "../utils/api";

export function EmployeesTab() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newEmployeeId, setNewEmployeeId] = useState("");
  const [newEmployeeName, setNewEmployeeName] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [editingName, setEditingName] = useState("");

  // Lade Benutzer beim Start
  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await api.getUsers();
      if (Array.isArray(data)) {
        setUsers(data);
      } else {
        console.warn("Unerwartete Antwort vom Server:", data);
        setUsers([]);
      }
    } catch (err) {
      console.error("Fehler beim Laden der Benutzer:", err);
      let errorMessage = "Fehler beim Laden der Benutzer";
      if (err.status === 401) {
        errorMessage = "Nicht autorisiert. Bitte melden Sie sich erneut an.";
      } else if (err.status === 403) {
        errorMessage = "Keine Berechtigung. Sie benötigen Admin-Rechte.";
      } else if (err.message) {
        errorMessage = `Fehler: ${err.message}`;
      } else if (err.data?.detail) {
        errorMessage = `Fehler: ${err.data.detail}`;
      }
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleAddEmployee = async () => {
    if (!newEmployeeId.trim()) {
      alert("Bitte geben Sie eine Mitarbeiter-ID ein");
      return;
    }

    try {
      await api.createUser({
        employee_id: newEmployeeId.trim(),
        name: newEmployeeName.trim() || null,
        is_admin: isAdmin
      });
      
      setNewEmployeeId("");
      setNewEmployeeName("");
      setIsAdmin(false);
      setShowAddForm(false);
      await loadUsers();
      alert(`Benutzer ${newEmployeeId.trim()} erfolgreich erstellt!`);
    } catch (err) {
      console.error("Fehler beim Erstellen des Benutzers:", err);
      let errorMessage = "Fehler beim Erstellen des Benutzers";
      if (err.status === 400) {
        errorMessage = err.data?.detail || "Die Mitarbeiter-ID existiert bereits oder die Anfrage ist ungültig.";
      } else if (err.status === 401) {
        errorMessage = "Nicht autorisiert. Bitte melden Sie sich erneut an.";
      } else if (err.status === 403) {
        errorMessage = "Keine Berechtigung. Sie benötigen Admin-Rechte.";
      } else if (err.message) {
        errorMessage = err.message;
      } else if (err.data?.detail) {
        errorMessage = err.data.detail;
      }
      alert(errorMessage);
    }
  };

  const handleToggleActive = async (userId, currentStatus) => {
    try {
      await api.updateUser(userId, {
        is_active: !currentStatus
      });
      await loadUsers();
    } catch (err) {
      console.error("Fehler beim Aktualisieren des Benutzers:", err);
      alert("Fehler beim Aktualisieren des Benutzers");
    }
  };

  const handleToggleAdmin = async (userId, currentStatus) => {
    if (!confirm("Möchten Sie die Admin-Rechte wirklich ändern?")) {
      return;
    }

    try {
      await api.updateUser(userId, {
        is_admin: !currentStatus
      });
      await loadUsers();
    } catch (err) {
      console.error("Fehler beim Aktualisieren des Benutzers:", err);
      alert("Fehler beim Aktualisieren des Benutzers");
    }
  };

  const handleDeleteUser = async (userId, employeeId) => {
    if (!confirm(`Möchten Sie den Benutzer ${employeeId} wirklich löschen?`)) {
      return;
    }

    try {
      await api.deleteUser(userId);
      await loadUsers();
      alert(`Benutzer ${employeeId} wurde gelöscht`);
    } catch (err) {
      console.error("Fehler beim Löschen des Benutzers:", err);
      alert(err.message || "Fehler beim Löschen des Benutzers");
    }
  };

  const handleStartEditName = (user) => {
    setEditingUserId(user.id);
    setEditingName(user.name || "");
  };

  const handleSaveName = async (userId) => {
    try {
      await api.updateUser(userId, {
        name: editingName.trim() || null
      });
      setEditingUserId(null);
      setEditingName("");
      await loadUsers();
    } catch (err) {
      console.error("Fehler beim Aktualisieren des Namens:", err);
      alert("Fehler beim Aktualisieren des Namens");
    }
  };

  const handleCancelEditName = () => {
    setEditingUserId(null);
    setEditingName("");
  };

  if (loading) {
    return (
      <div className="card">
        <div className="card-content">
          <p>Lädt Benutzer...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <span>Benutzerverwaltung ({users.length})</span>
        <button 
          className="btn btn-primary"
          onClick={() => setShowAddForm(!showAddForm)}
        >
          {showAddForm ? "Abbrechen" : "+ Neuer Benutzer"}
        </button>
      </div>

      {error && (
        <div style={{
          background: "#fee2e2",
          color: "#991b1b",
          padding: "12px 20px",
          margin: "10px 20px"
        }}>
          {error}
        </div>
      )}

      {showAddForm && (
        <div className="card-content" style={{ borderBottom: "1px solid #e5e7eb" }}>
          <div className="form-group">
            <div className="form-label">Mitarbeiter-ID</div>
            <input
              type="text"
              className="input"
              placeholder="z.B. 776, 777, user1"
              value={newEmployeeId}
              onChange={(e) => setNewEmployeeId(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleAddEmployee()}
            />
          </div>

          <div className="form-group" style={{ marginTop: "15px" }}>
            <div className="form-label">Name (optional)</div>
            <input
              type="text"
              className="input"
              placeholder="z.B. Andreas Müller"
              value={newEmployeeName}
              onChange={(e) => setNewEmployeeName(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleAddEmployee()}
            />
            <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px" }}>
              Der Name wird im Header angezeigt (z.B. "👤 Andreas Müller" statt "👤 776")
            </div>
          </div>

          <div className="form-group" style={{ marginTop: "15px" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={isAdmin}
                onChange={(e) => setIsAdmin(e.target.checked)}
              />
              <span>Als Administrator anlegen</span>
            </label>
          </div>

          <div style={{ marginTop: "15px", display: "flex", gap: "10px" }}>
            <button className="btn btn-primary" onClick={handleAddEmployee}>
              Benutzer erstellen
            </button>
            <button className="btn" onClick={() => {
              setShowAddForm(false);
              setNewEmployeeId("");
              setNewEmployeeName("");
              setIsAdmin(false);
            }}>
              Abbrechen
            </button>
          </div>

          <div style={{
            marginTop: "15px",
            padding: "12px",
            background: "#f0f9ff",
            borderRadius: "6px",
            fontSize: "13px",
            color: "#0369a1"
          }}>
            <strong>ℹ️ Hinweis:</strong> Das Passwort wird automatisch auf die Mitarbeiter-ID gesetzt.
          </div>
        </div>
      )}

      <div className="card-content">
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #e5e7eb" }}>
              <th style={{ textAlign: "left", padding: "12px", fontWeight: "600" }}>Mitarbeiter-ID</th>
              <th style={{ textAlign: "left", padding: "12px", fontWeight: "600" }}>Name</th>
              <th style={{ textAlign: "center", padding: "12px", fontWeight: "600" }}>Rolle</th>
              <th style={{ textAlign: "center", padding: "12px", fontWeight: "600" }}>Status</th>
              <th style={{ textAlign: "right", padding: "12px", fontWeight: "600" }}>Aktionen</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} style={{ borderBottom: "1px solid #e5e7eb" }}>
                <td style={{ padding: "12px" }}>
                  <strong>{user.employee_id}</strong>
                </td>
                <td style={{ padding: "12px" }}>
                  {editingUserId === user.id ? (
                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      <input
                        type="text"
                        className="input"
                        style={{ width: "200px", padding: "6px 8px", fontSize: "14px" }}
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyPress={(e) => {
                          if (e.key === "Enter") handleSaveName(user.id);
                          if (e.key === "Escape") handleCancelEditName();
                        }}
                        autoFocus
                      />
                      <button
                        className="btn btn-sm"
                        onClick={() => handleSaveName(user.id)}
                        title="Speichern"
                      >
                        ✓
                      </button>
                      <button
                        className="btn btn-sm"
                        onClick={handleCancelEditName}
                        title="Abbrechen"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      <span>{user.name || <span style={{ color: "#9ca3af", fontStyle: "italic" }}>Kein Name</span>}</span>
                      <button
                        className="btn btn-sm btn-ghost"
                        onClick={() => handleStartEditName(user)}
                        title="Name bearbeiten"
                        style={{ padding: "2px 6px", fontSize: "12px" }}
                      >
                        ✏️
                      </button>
                    </div>
                  )}
                </td>
                <td style={{ textAlign: "center", padding: "12px" }}>
                  <span style={{
                    padding: "4px 12px",
                    borderRadius: "12px",
                    fontSize: "12px",
                    fontWeight: "600",
                    background: user.is_admin ? "#fee2e2" : "#e0e7ff",
                    color: user.is_admin ? "#991b1b" : "#3730a3"
                  }}>
                    {user.is_admin ? "Admin" : "Mitarbeiter"}
                  </span>
                </td>
                <td style={{ textAlign: "center", padding: "12px" }}>
                  <span style={{
                    padding: "4px 12px",
                    borderRadius: "12px",
                    fontSize: "12px",
                    fontWeight: "600",
                    background: user.is_active ? "#d1fae5" : "#f3f4f6",
                    color: user.is_active ? "#065f46" : "#6b7280"
                  }}>
                    {user.is_active ? "Aktiv" : "Deaktiviert"}
                  </span>
                </td>
                <td style={{ textAlign: "right", padding: "12px" }}>
                  <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                    <button
                      className="btn btn-sm"
                      onClick={() => handleToggleActive(user.id, user.is_active)}
                      title={user.is_active ? "Deaktivieren" : "Aktivieren"}
                    >
                      {user.is_active ? "🔒 Deaktivieren" : "✅ Aktivieren"}
                    </button>
                    <button
                      className="btn btn-sm"
                      onClick={() => handleToggleAdmin(user.id, user.is_admin)}
                      title="Admin-Rechte ändern"
                    >
                      {user.is_admin ? "👤 Mitarbeiter" : "👑 Admin"}
                    </button>
                    <button
                      className="btn btn-sm btn-ghost text-red"
                      onClick={() => handleDeleteUser(user.id, user.employee_id)}
                      title="Löschen"
                    >
                      🗑️ Löschen
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {users.length === 0 && (
          <div style={{ textAlign: "center", padding: "40px", color: "#6b7280" }}>
            Keine Benutzer vorhanden
          </div>
        )}
      </div>
    </div>
  );
}
