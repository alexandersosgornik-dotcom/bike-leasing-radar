# Wiederherstellung nach beschädigtem Ordner

## 🚨 Sofort-Maßnahmen

### Schritt 1: Prüfen Sie, was noch vorhanden ist

1. **Prüfen Sie den beschädigten Ordner:**
   - Ist die Datei `backend/sql_app.db` noch vorhanden? (DAS IST DAS WICHTIGSTE!)
   - Sind die Ordner `backend/` und `frontend/` noch vorhanden?
   - Sind die Dateien `INSTALL.bat`, `START_TOOL_AUTO.bat` noch vorhanden?

2. **Prüfen Sie den Ziel-Ordner (wohin Sie kopiert haben):**
   - Ist dort eine vollständige Kopie?
   - Funktioniert das Tool dort?

### Schritt 2: Datenbank retten (KRITISCH!)

**Die Datenbank-Datei ist das Wichtigste!** Sie enthält alle Ihre Vertragsdaten.

1. **Suchen Sie nach `sql_app.db`:**
   - Im beschädigten Ordner: `backend/sql_app.db`
   - Im Ziel-Ordner: `backend/sql_app.db`
   - In Windows-Papierkorb (falls gelöscht)

2. **Kopieren Sie die Datenbank-Datei sofort an einen sicheren Ort:**
   ```
   C:\BACKUP_BIKE_LEASING\sql_app.db
   ```

3. **Auch diese Dateien sind wichtig:**
   - `backend/sql_app.db-shm` (falls vorhanden)
   - `backend/sql_app.db-wal` (falls vorhanden)
   - `backend/service-account-key.json` (Google Calendar, falls verwendet)

### Schritt 3: Wiederherstellung

#### Option A: Ziel-Ordner ist vollständig (EMPFOHLEN)

Wenn der Ziel-Ordner (wohin Sie kopiert haben) vollständig ist:

1. **Prüfen Sie, ob das Tool dort funktioniert:**
   - Öffnen Sie den Ziel-Ordner
   - Führen Sie `START_TOOL_AUTO.bat` aus
   - Prüfen Sie, ob alle Daten vorhanden sind

2. **Wenn alles funktioniert:**
   - Der Ziel-Ordner ist jetzt Ihr neuer Haupt-Ordner
   - Sie können den beschädigten Ordner löschen (nach Backup!)

#### Option B: Ziel-Ordner ist unvollständig

1. **Kopieren Sie die Datenbank vom beschädigten Ordner:**
   - Finden Sie `backend/sql_app.db` im beschädigten Ordner
   - Kopieren Sie sie in den Ziel-Ordner: `ZIEL_ORDNER/backend/sql_app.db`

2. **Prüfen Sie, ob andere wichtige Dateien fehlen:**
   - `backend/service-account-key.json`
   - `frontend/public/*.xlsx` (Import-Dateien)
   - `frontend/public/*.csv` (Import-Dateien)

#### Option C: Beide Ordner sind beschädigt

1. **Versuchen Sie, Dateien aus dem Papierkorb wiederherzustellen:**
   - Öffnen Sie den Windows-Papierkorb
   - Suchen Sie nach `sql_app.db`
   - Stellen Sie die Datei wieder her

2. **Prüfen Sie Windows-Versionsverlauf (falls aktiviert):**
   - Rechtsklick auf den Ordner → "Vorherige Versionen wiederherstellen"
   - Wählen Sie eine Version von vor dem Kopieren

3. **Prüfen Sie, ob ein Backup existiert:**
   - Schauen Sie in `DOKUMENTATION_UND_TOOLS/Tools/` nach Backup-Dateien
   - Prüfen Sie andere Laufwerke/Ordner nach Backups

## 🔧 Schritt-für-Schritt Wiederherstellung

### Wenn die Datenbank noch vorhanden ist:

1. **Erstellen Sie einen neuen, sauberen Ordner:**
   ```
   C:\bike-leasing-windows-NEU\
   ```

2. **Kopieren Sie die Datenbank-Datei:**
   - Von: `BESCHAEDIGTER_ORDNER/backend/sql_app.db`
   - Nach: `C:\bike-leasing-windows-NEU\backend\sql_app.db`
   - **WICHTIG:** Erstellen Sie den `backend`-Ordner vorher!

3. **Kopieren Sie den gesamten Projektordner (ohne beschädigte Teile):**
   - Verwenden Sie den Ziel-Ordner als Quelle (falls vollständig)
   - Oder kopieren Sie Datei für Datei manuell

4. **Führen Sie Setup aus:**
   ```cmd
   cd C:\bike-leasing-windows-NEU
   SETUP_NEUER_RECHNER.bat
   ```

5. **Kopieren Sie die Datenbank zurück:**
   ```cmd
   copy "C:\BACKUP_BIKE_LEASING\sql_app.db" "C:\bike-leasing-windows-NEU\backend\sql_app.db"
   ```

6. **Testen Sie das Tool:**
   ```cmd
   START_TOOL_AUTO.bat
   ```

### Wenn die Datenbank verloren ist:

1. **Prüfen Sie alle möglichen Orte:**
   - Papierkorb
   - Vorherige Versionen (Windows)
   - Andere Laufwerke
   - Backup-Ordner

2. **Wenn keine Datenbank gefunden wird:**
   - Sie müssen die Daten neu importieren
   - Verwenden Sie Ihre Excel/CSV-Dateien
   - Gehen Sie zu "Einstellungen" → "Import"

## 📋 Checkliste zur Wiederherstellung

- [ ] Datenbank-Datei (`sql_app.db`) gefunden und gesichert
- [ ] Ziel-Ordner auf Vollständigkeit geprüft
- [ ] Wichtige Dateien identifiziert
- [ ] Neuer sauberer Ordner erstellt
- [ ] Setup ausgeführt
- [ ] Datenbank wiederhergestellt
- [ ] Tool getestet
- [ ] Alle Daten vorhanden

## 🛡️ Für die Zukunft: Sicheres Kopieren

**NIEMALS einfach verschieben!** Immer kopieren und dann prüfen:

1. **Kopieren Sie den Ordner** (nicht verschieben!)
2. **Prüfen Sie, ob die Kopie vollständig ist**
3. **Testen Sie das Tool in der Kopie**
4. **Erst dann können Sie den Original-Ordner löschen**

Verwenden Sie das neue Skript `SICHERES_BACKUP.bat` für zukünftige Backups!


