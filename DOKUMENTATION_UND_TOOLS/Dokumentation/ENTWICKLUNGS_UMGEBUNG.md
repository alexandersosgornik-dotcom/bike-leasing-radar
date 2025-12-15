# Entwicklungs-Umgebung Setup

## 🎯 Überblick

Diese Anleitung zeigt Ihnen, wie Sie eine **separate Entwicklungsumgebung** einrichten, in der Sie weiterentwickeln können, während die Produktionsumgebung von anderen getestet wird.

## 📋 Lösung: Separate DEV-Umgebung

### Vorteile:
- ✅ Parallel arbeiten ohne Produktion zu stören
- ✅ Testen von Änderungen vor Übernahme
- ✅ Separate Datenbanken (keine Datenvermischung)
- ✅ Eigene Ports (DEV: 8002/5174, PROD: 8000/5173)
- ✅ Einfaches Synchronisieren von Änderungen

## 🚀 Schnellstart

### Schritt 1: DEV-Umgebung erstellen

1. **Führen Sie aus:** `SETUP_DEV_ENVIRONMENT.bat`
   - Dies erstellt einen neuen Ordner: `bike-leasing-windows-DEV`
   - Kopiert alle Projektdateien (außer Daten)
   - Erstellt separate Python-Umgebung
   - Konfiguriert eigene Ports

### Schritt 2: DEV-Umgebung starten

1. Öffnen Sie den Ordner: `bike-leasing-windows-DEV`
2. Führen Sie aus: `START_DEV.bat`
3. DEV-Umgebung läuft auf:
   - Frontend: http://192.168.1.29:5174
   - Backend: http://192.168.1.29:8002

### Schritt 3: Entwickeln und Testen

- Entwickeln Sie Ihre Änderungen in der DEV-Umgebung
- Testen Sie alles gründlich
- Die Produktionsumgebung bleibt unverändert

### Schritt 4: Änderungen übernehmen (INTELLIGENT & AUTOMATISCH!)

Wenn alles funktioniert:

1. **Führen Sie aus:** `SYNC_DEV_TO_PRODUCTION.bat`
   - Das Skript **erkennt automatisch** alle geänderten Dateien
   - Nur geänderte Dateien werden kopiert
   - **Versionsnummer wird automatisch erhöht** (z.B. 1.0.0 → 1.1.0)
   - Version wird in allen relevanten Dateien aktualisiert
2. Starten Sie die Produktions-Server neu
3. Die neue Version wird automatisch im Login-Bildschirm angezeigt! ✨

## 📁 Ordnerstruktur

```
Desktop/
├── bike-leasing-windows/          ← PRODUKTION (Port 8000/5173)
│   ├── backend/
│   ├── frontend/
│   └── START_TOOL_AUTO.bat
│
└── bike-leasing-windows-DEV/      ← ENTWICKLUNG (Port 8002/5174)
    ├── backend/
    ├── frontend/
    └── START_DEV.bat
```

## 🔄 Ports-Übersicht

| Umgebung | Backend | Frontend |
|----------|---------|----------|
| **Produktion** | 8000 | 5173 |
| **Entwicklung** | 8002 | 5174 |

## ⚠️ Wichtige Hinweise

### Was wird NICHT kopiert:
- `venv/` (virtuelle Umgebung)
- `node_modules/` (Frontend-Dependencies)
- `*.db` (Datenbankdateien)
- `.env` Dateien (Konfiguration)
- `service-account-key.json` (Google Credentials)

### Datenbanken:
- **Produktion:** `bike-leasing-windows/backend/sql_app.db`
- **Entwicklung:** `bike-leasing-windows-DEV/backend/sql_app.db`
- Die Datenbanken sind **vollständig getrennt**

### Konfiguration:
- DEV verwendet automatisch Port 8002 für Backend
- Frontend .env wird automatisch erstellt mit DEV-Ports
- Produktion bleibt unverändert

## 🔧 Erweiterte Nutzung

### Option 2: Git-Branches (für Profis)

Falls Sie Git verwenden möchten:

```bash
# Git initialisieren
git init
git add .
git commit -m "Initial commit"

# Entwicklungsbranch erstellen
git checkout -b develop

# Entwickeln, testen, committen
git add .
git commit -m "Neue Features"

# Zurück zu Produktion (main)
git checkout main

# Änderungen übernehmen
git merge develop
```

### Manuelle Synchronisation einzelner Dateien

Sie können auch einzelne Dateien manuell kopieren:

```batch
REM Beispiel: Nur eine Datei kopieren
copy "bike-leasing-windows-DEV\backend\routers\calendar.py" "bike-leasing-windows\backend\routers\calendar.py"
```

## 🆘 Probleme beheben

### "DEV-Ordner nicht gefunden"
- Führen Sie zuerst `SETUP_DEV_ENVIRONMENT.bat` aus

### "Port bereits belegt"
- Stellen Sie sicher, dass die Produktionsumgebung Port 8000/5173 verwendet
- DEV verwendet automatisch Port 8002/5174

### "Änderungen werden nicht übernommen"
- Stellen Sie sicher, dass Sie die richtigen Dateien synchronisiert haben
- Starten Sie die Produktions-Server neu nach der Synchronisation

## 📝 Workflow-Beispiel

1. **Morgens:** DEV-Umgebung starten (`START_DEV.bat`)
2. **Während des Tages:** In DEV entwickeln und testen
3. **Abends:** Änderungen in Produktion übernehmen (`SYNC_DEV_TO_PRODUCTION.bat`)
4. **Nach Übernahme:** Produktions-Server neu starten

## ✅ Checkliste vor Übernahme

- [ ] Alle Änderungen in DEV getestet
- [ ] Keine Fehler in der Konsole
- [ ] Funktionen funktionieren wie erwartet
- [ ] Backup der Produktion erstellt (optional)
- [ ] Synchronisations-Skript ausgeführt
- [ ] Produktions-Server neu gestartet
- [ ] Produktion getestet

