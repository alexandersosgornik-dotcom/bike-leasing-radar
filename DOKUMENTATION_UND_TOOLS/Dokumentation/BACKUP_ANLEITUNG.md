# 💾 Backup & Wiederherstellung - Anleitung

Diese Anleitung erklärt, wie Sie Backups Ihrer Bike Leasing Radar Datenbank erstellen und wiederherstellen.

---

## 📦 Backup erstellen

### Automatisches Backup (empfohlen)

1. **Öffnen Sie ein Terminal/PowerShell** im `backend`-Verzeichnis
2. **Führen Sie aus:**
   ```bash
   python backup_database.py
   ```

3. **Das Skript:**
   - Erkennt automatisch den Datenbanktyp (SQLite oder PostgreSQL)
   - Erstellt ein Backup mit Timestamp
   - Speichert es im `backups/`-Verzeichnis
   - Zeigt alle verfügbaren Backups an

### Beispiel-Ausgabe:

```
================================================================================
BACKUP - Bike Leasing Radar Datenbank
================================================================================

📦 Datenbanktyp: SQLite

✅ Backup erfolgreich erstellt!
   Datei: C:\...\backups\bike_leasing_backup_20241209_143022.db
   Größe: 1234.56 KB

📋 Verfügbare Backups:
================================================================================
1. bike_leasing_backup_20241209_143022.db
   Größe: 1234.56 KB
   Erstellt: 2024-12-09 14:30:22
```

---

## 🔄 Wiederherstellung

### ⚠️ WICHTIG: Vor der Wiederherstellung

1. **Erstellen Sie ein aktuelles Backup** der bestehenden Datenbank
2. **Stoppen Sie den Server** (falls er läuft)
3. **Stellen Sie sicher**, dass Sie das richtige Backup auswählen

### Wiederherstellung durchführen

1. **Öffnen Sie ein Terminal/PowerShell** im `backend`-Verzeichnis
2. **Führen Sie aus:**
   ```bash
   python restore_database.py
   ```

3. **Das Skript:**
   - Zeigt alle verfügbaren Backups
   - Fragt nach Bestätigung
   - Erstellt automatisch eine Sicherheitskopie der aktuellen Datenbank
   - Stellt das ausgewählte Backup wieder her

### Beispiel-Ausgabe:

```
================================================================================
WIEDERHERSTELLUNG - Bike Leasing Radar Datenbank
================================================================================

⚠️ WICHTIG: Diese Aktion überschreibt die aktuelle Datenbank!
⚠️ Stellen Sie sicher, dass Sie ein aktuelles Backup haben!

📋 Verfügbare Backups:
================================================================================
1. bike_leasing_backup_20241209_143022.db
   Größe: 1234.56 KB
   Erstellt: 2024-12-09 14:30:22

================================================================================
Wählen Sie ein Backup (1-1) oder 'q' zum Abbrechen: 1

📦 Ausgewähltes Backup: bike_leasing_backup_20241209_143022.db

📦 Datenbanktyp: SQLite

⚠️ Erstelle Sicherheitskopie der aktuellen Datenbank...
   Sicherheitskopie: sql_app.db.old_bike_leasing_backup_20241209_143022
📥 Stelle Datenbank wieder her...
✅ Wiederherstellung erfolgreich!
   Datenbank: sql_app.db
   Größe: 1234.56 KB
```

---

## 📁 Backup-Verzeichnis

Alle Backups werden im Verzeichnis `backups/` gespeichert:

```
bike-leasing-windows/
├── backend/
│   ├── backup_database.py
│   ├── restore_database.py
│   └── sql_app.db
└── backups/
    ├── bike_leasing_backup_20241209_143022.db
    ├── bike_leasing_backup_20241208_120000.db
    └── ...
```

---

## 🔧 Unterstützte Datenbanken

### SQLite (Standard)

- **Backup:** Kopiert die `.db`-Datei
- **Wiederherstellung:** Ersetzt die `.db`-Datei
- **Keine zusätzlichen Tools erforderlich**

### PostgreSQL

- **Backup:** Verwendet `pg_dump` (komprimiertes Format)
- **Wiederherstellung:** Verwendet `pg_restore` oder `psql`
- **Erfordert:** PostgreSQL-Tools installiert

---

## 📅 Backup-Strategie

### Empfohlene Backup-Häufigkeit

- **Täglich:** Für aktive Nutzung
- **Wöchentlich:** Für geringere Nutzung
- **Vor Updates:** Immer vor größeren Änderungen

### Automatisches Backup einrichten (Windows)

1. **Erstellen Sie eine Batch-Datei** `backup.bat`:
   ```batch
   @echo off
   cd /d "C:\Pfad\zum\bike-leasing-windows\backend"
   python backup_database.py
   ```

2. **Windows Task Scheduler:**
   - Öffnen Sie "Aufgabenplanung"
   - Erstellen Sie eine neue Aufgabe
   - Trigger: Täglich um 2:00 Uhr
   - Aktion: Führen Sie `backup.bat` aus

---

## 🆘 Fehlerbehebung

### "pg_dump nicht gefunden"

**Problem:** PostgreSQL-Tools sind nicht installiert oder nicht im PATH.

**Lösung:**
1. Installieren Sie PostgreSQL (falls nicht vorhanden)
2. Fügen Sie PostgreSQL `bin`-Verzeichnis zum PATH hinzu
3. Oder verwenden Sie SQLite (einfacher für lokale Installationen)

### "Backup-Datei ist leer"

**Problem:** Das Backup wurde nicht korrekt erstellt.

**Lösung:**
1. Prüfen Sie die Berechtigungen im `backups/`-Verzeichnis
2. Stellen Sie sicher, dass genug Speicherplatz vorhanden ist
3. Prüfen Sie die Datenbankverbindung

### "Datenbank wird nicht wiederhergestellt"

**Problem:** Die Wiederherstellung schlägt fehl.

**Lösung:**
1. Stellen Sie sicher, dass der Server gestoppt ist
2. Prüfen Sie, ob die Backup-Datei nicht beschädigt ist
3. Versuchen Sie ein anderes Backup

---

## ✅ Checkliste vor Wiederherstellung

- [ ] Aktuelles Backup erstellt
- [ ] Server gestoppt
- [ ] Richtiges Backup ausgewählt
- [ ] Genug Speicherplatz vorhanden
- [ ] Berechtigungen für Backup-Verzeichnis geprüft

---

## 📞 Support

Bei Problemen:
1. Prüfen Sie diese Anleitung
2. Prüfen Sie die Fehlermeldungen im Terminal
3. Wenden Sie sich an den Administrator

---

**Wichtig:** Regelmäßige Backups sind essentiell für den Schutz Ihrer Daten! 💾

