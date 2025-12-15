# 🚀 Server-Anleitung: Starten, Stoppen und Datenbank

## 📋 Inhaltsverzeichnis
1. [Server starten](#server-starten)
2. [Server stoppen](#server-stoppen)
3. [Datenbank & Daten-Speicherung](#datenbank--daten-speicherung)
4. [Wichtige Dateien & Speicherorte](#wichtige-dateien--speicherorte)
5. [Häufige Fragen](#häufige-fragen)

---

## 🟢 Server starten

### Option 1: Automatischer Start (EMPFOHLEN)
1. **Doppelklick auf:** `START_TOOL_AUTO.bat`
2. Warte ca. 10 Sekunden, bis beide Server gestartet sind
3. Der Browser öffnet sich automatisch

**Was passiert:**
- ✅ Backend startet auf Port 8000 (oder 8001, falls 8000 belegt ist)
- ✅ Frontend startet auf Port 5173
- ✅ `.env`-Datei wird automatisch konfiguriert
- ✅ Browser öffnet sich automatisch

### Option 2: Manueller Start

**Backend starten:**
```bash
cd backend
call venv\Scripts\activate.bat
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

**Frontend starten (neues Fenster):**
```bash
cd frontend
npm run dev
```

---

## 🔴 Server stoppen

### Methode 1: Über die Fenster schließen (EMPFOHLEN)
- **Backend-Fenster:** Klicke auf das **X** im cmd-Fenster
- **Frontend-Fenster:** Klicke auf das **X** im cmd-Fenster
- ✅ Alle Daten werden automatisch gespeichert

### Methode 2: Über Task-Manager
1. Öffne Task-Manager (Strg + Shift + Esc)
2. Suche nach:
   - `python.exe` oder `python3.13.exe` (Backend)
   - `node.exe` (Frontend)
3. Rechtsklick → "Task beenden"

### Methode 3: Über Kommandozeile
```bash
# Backend beenden
taskkill /F /IM python.exe

# Frontend beenden
taskkill /F /IM node.exe
```

**⚠️ WICHTIG:** 
- Bevor du den Server beendest, warte bis alle Änderungen gespeichert sind
- Im Normalfall werden Änderungen sofort in der Datenbank gespeichert

---

## 💾 Datenbank & Daten-Speicherung

### ✅ Daten werden IMMER gespeichert!

**Wichtigste Erkenntnis:** 
Die Daten werden in einer **SQLite-Datenbank-Datei** gespeichert. Diese Datei bleibt erhalten, auch wenn der Server aus- und wieder eingeschaltet wird.

### 📁 Wo werden die Daten gespeichert?

**Datenbank-Datei:**
```
backend/sql_app.db
```

**Diese Datei enthält:**
- ✅ Alle Verträge (Contracts/Datasets)
- ✅ Alle Benutzer (Users)
- ✅ Alle Änderungen und Historie
- ✅ Alle Einstellungen

### 🔄 Was passiert beim Start/Stopp?

**Beim ersten Start:**
1. Die Datenbank-Datei `sql_app.db` wird erstellt (falls nicht vorhanden)
2. Alle Tabellen werden automatisch angelegt
3. Standard-Benutzer werden erstellt (falls nicht vorhanden):
   - `admin` (Admin-Benutzer)
   - `776` (Standard-Benutzer)

**Beim erneuten Start:**
1. Die bestehende Datenbank-Datei wird geladen
2. ✅ **ALLE Daten sind noch da!**
3. ✅ Alle Verträge, Benutzer, Einstellungen bleiben erhalten

**Beim Stoppen:**
1. Alle aktuellen Änderungen werden in die Datenbank geschrieben
2. Die Datenbank-Datei wird auf die Festplatte gespeichert
3. ✅ **Nichts geht verloren!**

### 📊 Datenbank-Struktur

Die Datenbank wird automatisch verwaltet. Du musst:
- ❌ **NICHT** manuell Tabellen erstellen
- ❌ **NICHT** die Datenbank-Datei löschen (außer für einen kompletten Reset)
- ✅ Einfach den Server starten/stoppen - alles andere passiert automatisch

### 🔒 Backup der Datenbank

**Wichtig für die Sicherheit:**

Die Datei `backend/sql_app.db` sollte regelmäßig gesichert werden:

**Manuelle Sicherung:**
1. Stoppe den Server
2. Kopiere `backend/sql_app.db`
3. Speichere die Kopie an einem sicheren Ort

**Automatische Sicherung (kann eingerichtet werden):**
- Windows Task Scheduler
- Externe Backup-Software

---

## 📂 Wichtige Dateien & Speicherorte

### Backend-Dateien:
```
backend/
├── sql_app.db          ← DATENBANK (wichtig für Backup!)
├── main.py             ← Backend-Hauptdatei
├── database.py         ← Datenbank-Konfiguration
├── models.py           ← Datenbank-Modelle
└── requirements.txt    ← Python-Abhängigkeiten
```

### Frontend-Dateien:
```
frontend/
├── .env                ← Backend-URL Konfiguration
└── src/                ← Frontend-Code
```

### Start-Skripte:
```
START_TOOL_AUTO.bat     ← Automatischer Start (EMPFOHLEN)
INSTALL.bat             ← Installation der Abhängigkeiten
```

---

## ❓ Häufige Fragen

### Q: Werden meine Daten gespeichert, wenn ich den Server ausmache?
**A:** ✅ **JA!** Alle Daten werden in `backend/sql_app.db` gespeichert und bleiben erhalten.

### Q: Wird die Datenbank nur einmal generiert?
**A:** ✅ Die Datenbank-Datei wird **einmal erstellt** (beim ersten Start), aber beim **jeden Start** geladen. Die Datei bleibt bestehen.

### Q: Was passiert, wenn ich `sql_app.db` lösche?
**A:** ⚠️ **ALLE Daten gehen verloren!** Beim nächsten Start wird eine neue, leere Datenbank erstellt.

### Q: Kann ich die Datenbank auf einen anderen Computer kopieren?
**A:** ✅ **JA!** Kopiere einfach `backend/sql_app.db` auf den anderen Computer und starte dort den Server.

### Q: Wie starte ich den Server nach einem Neustart des Computers?
**A:** Einfach `START_TOOL_AUTO.bat` ausführen. Die Datenbank wird automatisch geladen.

### Q: Muss ich die Datenbank manuell erstellen?
**A:** ❌ **NEIN!** Die Datenbank wird beim ersten Start automatisch erstellt.

### Q: Wo sehe ich, ob der Server läuft?
**A:** 
- Backend: Öffne `http://localhost:8000/api/health` (oder Port 8001)
- Frontend: Öffne `http://localhost:5173`
- Oder: Prüfe die cmd-Fenster - sie sollten geöffnet sein

### Q: Was mache ich, wenn Port 8000 belegt ist?
**A:** Das Script wechselt automatisch auf Port 8001. Die `.env`-Datei wird automatisch angepasst.

### Q: Wie kann ich alle Daten löschen und neu starten?
**A:** 
1. Stoppe den Server
2. Lösche `backend/sql_app.db`
3. Starte den Server neu
4. Eine neue, leere Datenbank wird erstellt

---

## 🎯 Zusammenfassung

### ✅ Das Wichtigste:

1. **Starten:** `START_TOOL_AUTO.bat` ausführen
2. **Stoppen:** Fenster schließen (X klicken)
3. **Daten werden automatisch gespeichert** in `backend/sql_app.db`
4. **Daten bleiben erhalten**, auch nach Server-Neustart
5. **Backup wichtig:** Kopiere regelmäßig `sql_app.db`

### 🚨 WICHTIG:
- ❌ **NICHT** `sql_app.db` löschen, wenn du die Daten behalten willst
- ✅ Backup der Datenbank-Datei regelmäßig erstellen
- ✅ Server immer ordentlich beenden (X klicken), nicht einfach Computer ausschalten

---

**Erstellt:** 2025-11-26  
**Version:** 2.0.0

