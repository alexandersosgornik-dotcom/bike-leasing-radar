# Git Workflow auf Original-Rechner

## Übersicht

Auf dem Original-Rechner (wo Sie programmieren) haben Sie mehrere Optionen, um Änderungen zu committen und zu pushen.

## Option 1: Vollständiges Skript (Empfohlen)

### `GIT_COMMIT_UND_PUSH.bat`

**Verwendung:**
```bash
GIT_COMMIT_UND_PUSH.bat
```

**Was macht es?**
1. Zeigt Status aller Änderungen
2. Fügt alle Änderungen hinzu
3. Erstellt Commit (mit Nachricht)
4. Pusht auf Remote-Repository

**Vorteile:**
- ✅ Interaktiv (Sie können alles kontrollieren)
- ✅ Zeigt Status vorher
- ✅ Konfiguriert Remote automatisch (falls nötig)

## Option 2: Quick Commit (Schnell)

### `GIT_QUICK.bat`

**Verwendung:**
```bash
GIT_QUICK.bat "Meine Commit-Nachricht"
```

**Oder ohne Parameter:**
```bash
GIT_QUICK.bat
```

**Was macht es?**
- Fügt alle Änderungen hinzu
- Erstellt Commit
- Pusht automatisch

**Vorteile:**
- ✅ Sehr schnell
- ✅ Ein Befehl für alles
- ✅ Ideal für kleine Änderungen

## Option 3: Manuell (Professionell)

### Schritt für Schritt

```bash
# 1. Status prüfen
git status

# 2. Änderungen hinzufügen
git add .

# 3. Commit erstellen
git commit -m "Beschreibung der Änderung"

# 4. Pushen
git push
```

## Workflow-Beispiele

### Beispiel 1: Kleine Änderung
```bash
GIT_QUICK.bat "Fix: Status wird jetzt gespeichert"
```

### Beispiel 2: Größere Änderung
```bash
GIT_COMMIT_UND_PUSH.bat
# Dann interaktiv:
# - Commit-Nachricht eingeben
# - Bestätigen
```

### Beispiel 3: Mehrere Dateien
```bash
git add frontend/src/components/DashboardTab.jsx
git add backend/routers/data.py
git commit -m "Feature: Neue Verkauf-Kachel"
git push
```

## Gute Commit-Nachrichten

### Format:
```
Typ: Kurze Beschreibung

Längere Beschreibung (optional)
```

### Typen:
- `Fix:` - Bug-Fix
- `Feature:` - Neue Funktion
- `Update:` - Update/Änderung
- `Refactor:` - Code-Verbesserung
- `Style:` - CSS/Design-Änderungen
- `Docs:` - Dokumentation

### Beispiele:
```bash
"Fix: Status-Änderungen werden jetzt korrekt gespeichert"
"Feature: Neue Verkauf-Bearbeitung Kachel"
"Update: Modernisiertes CSS für Kalender"
"Refactor: Optimierte Datenbank-Abfragen"
"Style: Verbesserte Notizfelder"
```

## Täglicher Workflow

### Morgens:
```bash
# Neueste Änderungen holen (falls andere entwickelt haben)
git pull
```

### Während der Entwicklung:
1. Code schreiben
2. Testen
3. **NICHT** sofort committen (erst wenn es funktioniert)

### Abends oder nach Feature:
```bash
# Alle Änderungen committen
GIT_COMMIT_UND_PUSH.bat
```

## Wichtige Befehle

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

### Letzten Commit rückgängig
```bash
git reset --soft HEAD~1
```

### Remote-Repository prüfen
```bash
git remote -v
```

## Troubleshooting

### "Kein Remote-Repository"
```bash
# Remote hinzufügen
git remote add origin [URL]

# Dann pushen
git push -u origin master
```

### "Push fehlgeschlagen"
- Prüfen Sie Ihre Internetverbindung
- Prüfen Sie ob Sie Berechtigung haben
- Prüfen Sie die Remote-URL: `git remote -v`

### "Konflikte"
```bash
# Konflikte anzeigen
git status

# Konflikte manuell lösen
# Dann:
git add .
git commit -m "Konflikte gelöst"
```

## Best Practices

1. **Regelmäßig committen** - Nicht zu lange warten
2. **Aussagekräftige Nachrichten** - Beschreiben Sie was geändert wurde
3. **Vor Push testen** - Stellen Sie sicher, dass alles funktioniert
4. **Kleine Commits** - Ein Commit pro Feature/Fix
5. **Nicht große Dateien** - Datenbank, node_modules, etc. ignorieren

## Zusammenfassung

**Schnell:**
```bash
GIT_QUICK.bat "Nachricht"
```

**Ausführlich:**
```bash
GIT_COMMIT_UND_PUSH.bat
```

**Manuell:**
```bash
git add .
git commit -m "Nachricht"
git push
```

Fertig! 🎉

