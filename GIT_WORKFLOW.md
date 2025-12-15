# Git Workflow - Bike Leasing Radar

## Übersicht

Git ermöglicht professionelle Versionskontrolle und einfache Synchronisation zwischen Rechnern.

## Erste Einrichtung

### 1. Git Setup ausführen

```bash
GIT_SETUP.bat
```

Das Skript:
- Prüft ob Git installiert ist
- Initialisiert das Repository (falls nötig)
- Fügt alle Dateien hinzu
- Erstellt den ersten Commit
- Konfiguriert Remote-Repository (optional)

### 2. GitHub/GitLab Repository erstellen (optional)

1. Gehen Sie zu [GitHub.com](https://github.com) oder [GitLab.com](https://gitlab.com)
2. Erstellen Sie ein neues Repository
3. Kopieren Sie die URL (z.B. `https://github.com/username/bike-leasing-radar.git`)
4. Im Setup-Skript eingeben

## Täglicher Workflow

### Änderungen committen

```bash
# 1. Status prüfen
git status

# 2. Alle Änderungen hinzufügen
git add .

# 3. Commit erstellen
git commit -m "Beschreibung der Änderung"

# 4. Auf Remote pushen (falls konfiguriert)
git push
```

### Beispiel-Commits

```bash
git commit -m "Fix: Status-Änderungen werden jetzt gespeichert"
git commit -m "Feature: Neue Verkauf-Bearbeitung Kachel"
git commit -m "Style: Modernisiertes CSS für Kalender"
git commit -m "Refactor: Optimierte Datenbank-Abfragen"
```

## Auf anderem Rechner einrichten

### Option 1: Klonen (erstes Mal)

```bash
# Repository klonen
git clone https://github.com/username/bike-leasing-radar.git
cd bike-leasing-radar

# Frontend-Abhängigkeiten installieren
cd frontend
npm install
cd ..

# Backend-Abhängigkeiten installieren
python -m venv venv
venv\Scripts\activate.bat
pip install -r requirements.txt

# Datenbank initialisieren (falls nötig)
cd backend
python init_data.py
python init_users.py
cd ..

# Tool starten
START_TOOL_AUTO.bat
```

### Option 2: Pull (Updates holen)

```bash
# In den Projekt-Ordner wechseln
cd bike-leasing-radar

# Neueste Änderungen holen
git pull

# Falls Frontend-Abhängigkeiten geändert wurden
cd frontend
npm install
cd ..

# Falls Backend-Abhängigkeiten geändert wurden
venv\Scripts\activate.bat
pip install -r requirements.txt

# Tool neu starten
START_TOOL_AUTO.bat
```

## Wichtige Git-Befehle

### Status prüfen
```bash
git status
```

### Änderungen anzeigen
```bash
git diff
```

### Commit-Historie
```bash
git log
```

### Letzten Commit rückgängig machen
```bash
git reset --soft HEAD~1
```

### Zu vorherigem Stand zurückkehren
```bash
git checkout [commit-hash]
```

## Was wird versioniert?

✅ **Versioniert:**
- Alle `.py` Dateien (Backend-Code)
- Alle `.jsx`, `.js`, `.css` Dateien (Frontend-Code)
- Konfigurationsdateien (`package.json`, `requirements.txt`)
- Dokumentation (`.md` Dateien)
- Start-Skripte (`.bat` Dateien)

❌ **NICHT versioniert** (siehe `.gitignore`):
- `node_modules/` (wird mit `npm install` installiert)
- `venv/` (wird mit `python -m venv` erstellt)
- `sql_app.db` (Datenbank - enthält alle Daten!)
- `service-account-key.json` (Google Calendar Credentials)
- `.env` Dateien (Umgebungsvariablen)
- `__pycache__/` (Python-Cache)

## Workflow-Vergleich

### Mit Git (Modern)
1. Code ändern
2. `git add .`
3. `git commit -m "Beschreibung"`
4. `git push`
5. Auf anderem Rechner: `git pull`

### Ohne Git (Alt)
1. Code ändern
2. `SYNC_AENDERUNGEN.bat` ausführen
3. Manuell kopieren

## Vorteile von Git

✅ **Versionskontrolle** - Alle Änderungen werden gespeichert  
✅ **Backup** - Code ist sicher gespeichert  
✅ **Rückgängig** - Fehler können rückgängig gemacht werden  
✅ **Kollaboration** - Mehrere Entwickler können zusammenarbeiten  
✅ **Branching** - Features können isoliert entwickelt werden  
✅ **Professionell** - Industriestandard

## Branching (Erweitert)

### Feature-Branch erstellen
```bash
git checkout -b feature/neue-funktion
```

### Zurück zum Master
```bash
git checkout master
```

### Feature zusammenführen
```bash
git merge feature/neue-funktion
```

## Troubleshooting

### "Git ist nicht installiert"
- Download: https://git-scm.com/download/win
- Installation durchführen
- Terminal neu starten

### "Repository nicht gefunden"
- Prüfen Sie ob Sie im richtigen Ordner sind
- `git init` ausführen

### "Konflikte beim Pull"
```bash
# Konflikte anzeigen
git status

# Konflikte manuell lösen
# Dann:
git add .
git commit -m "Merge-Konflikte gelöst"
```

### "Datenbank wurde versehentlich committed"
```bash
# Aus Git entfernen (aber lokal behalten)
git rm --cached backend/sql_app.db

# Commit
git commit -m "Remove database from version control"

# .gitignore prüfen
```

## Best Practices

1. **Regelmäßig committen** - Nicht zu lange warten
2. **Aussagekräftige Commit-Messages** - Beschreiben Sie was geändert wurde
3. **Vor Push testen** - Stellen Sie sicher, dass alles funktioniert
4. **Nicht große Dateien committen** - Datenbank, node_modules, etc.
5. **Regelmäßig pullen** - Bleiben Sie auf dem neuesten Stand

## Zusammenfassung

**Erste Einrichtung:**
```bash
GIT_SETUP.bat
```

**Täglicher Workflow:**
```bash
git add .
git commit -m "Beschreibung"
git push
```

**Auf anderem Rechner:**
```bash
git pull
```

Fertig! 🎉

