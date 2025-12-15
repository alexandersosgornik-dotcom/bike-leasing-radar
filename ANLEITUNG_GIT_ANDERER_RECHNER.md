# Git auf anderem Rechner einrichten

## Situation

Das Tool läuft bereits auf dem anderen Rechner, aber Git ist dort noch nicht eingerichtet. Diese Anleitung zeigt, wie Sie Git dort einrichten, ohne das laufende Tool zu stören.

## Option 1: Git einrichten (wenn noch nicht geschehen)

### Auf dem ANDEREN Rechner:

1. **Git installieren** (falls nicht vorhanden):
   - Download: https://git-scm.com/download/win
   - Installation durchführen

2. **Repository klonen oder initialisieren:**

   **Falls Sie ein Remote-Repository haben (GitHub/GitLab):**
   ```bash
   git clone [URL]
   cd bike-leasing-radar
   ```

   **Falls kein Remote-Repository:**
   ```bash
   # Im bestehenden Projekt-Ordner
   git init
   git remote add origin [URL vom Original-Rechner]
   git pull origin master
   ```

3. **Abhängigkeiten prüfen:**
   ```bash
   cd frontend
   npm install
   cd ..
   
   venv\Scripts\activate.bat
   pip install -r requirements.txt
   ```

## Option 2: Einfache Synchronisation (ohne Git)

Falls Git zu kompliziert ist, verwenden Sie weiterhin:

```bash
SETUP_FUER_ANDEREN_RECHNER.bat
```

oder

```bash
SYNC_AENDERUNGEN.bat
```

## Option 3: Git einrichten (wenn Tool läuft)

### Schritt 1: Git auf anderem Rechner installieren

1. Git herunterladen: https://git-scm.com/download/win
2. Installation durchführen
3. Terminal neu starten

### Schritt 2: Repository einrichten

**Im Projekt-Ordner auf dem anderen Rechner:**

```bash
# Prüfen ob bereits Git-Repository existiert
git status

# Falls nicht, initialisieren
git init

# Remote hinzufügen (URL vom Original-Rechner)
git remote add origin [URL]

# Erste Synchronisation
git pull origin master
```

### Schritt 3: Updates holen

**Einfach:**
```bash
GIT_PULL_NUR.bat
```

**Mit automatischem Neustart:**
```bash
GIT_UPDATE_AND_RESTART.bat
```

## Workflow

### Auf ORIGINAL-Rechner (wo Sie programmieren):

1. Code ändern
2. `git add .`
3. `git commit -m "Beschreibung"`
4. `git push`

### Auf ANDEREM Rechner (wo Tool läuft):

1. `GIT_PULL_NUR.bat` ausführen (holt Änderungen)
2. Tool manuell neu starten (falls nötig)

ODER

1. `GIT_UPDATE_AND_RESTART.bat` ausführen (holt Änderungen + startet neu)

## Wichtige Hinweise

✅ **Datenbank bleibt erhalten** - `sql_app.db` wird nicht überschrieben  
✅ **Tool läuft weiter** - Git-Pull stört das laufende Tool nicht  
✅ **Sicher** - Alle Änderungen werden gespeichert

## Falls Probleme auftreten

### "Git ist nicht installiert"
- Git von https://git-scm.com/download/win installieren

### "Kein Remote-Repository"
- Auf Original-Rechner: `git remote -v` ausführen
- URL kopieren
- Auf anderem Rechner: `git remote add origin [URL]`

### "Konflikte beim Pull"
```bash
# Konflikte anzeigen
git status

# Konflikte manuell lösen
# Dann:
git add .
git commit -m "Konflikte gelöst"
```

### "Tool startet nicht neu"
- Manuell: `START_TOOL_AUTO.bat` ausführen

## Zusammenfassung

**Erste Einrichtung auf anderem Rechner:**
1. Git installieren
2. Repository klonen oder initialisieren
3. Abhängigkeiten installieren

**Regelmäßige Updates:**
1. `GIT_PULL_NUR.bat` (nur Pull)
2. Oder: `GIT_UPDATE_AND_RESTART.bat` (Pull + Neustart)

Fertig! 🎉

