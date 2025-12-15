# Versionsverwaltung - Automatische Versionsnummern

## 🎯 Funktionsweise

Das System verwaltet Versionsnummern automatisch:

- **Aktuelle Version:** Gespeichert in `VERSION.txt`
- **Format:** `MAJOR.MINOR.PATCH` (z.B. `1.0.0`)
- **Automatische Erhöhung:** Bei jedem Sync wird die Minor-Version erhöht (1.0.0 → 1.1.0)

## 📍 Wo wird die Version angezeigt?

1. **Login-Bildschirm:** Direkt unter dem Titel "Bike Leasing Radar"
2. **Header:** Im Header oben rechts neben dem Titel
3. **Backend API:** In `/docs` (Swagger UI)

## 🔄 Automatische Aktualisierung

Beim Ausführen von `SYNC_DEV_TO_PRODUCTION.bat`:

1. Versionsnummer wird automatisch erhöht
2. Folgende Dateien werden aktualisiert:
   - `VERSION.txt` (Hauptdatei)
   - `backend/main.py` (FastAPI Version)
   - `frontend/package.json` (NPM Version)
   - `frontend/public/version.json` (für Frontend-Anzeige)

## 📝 Manuelle Versionsänderung

Falls Sie die Version manuell ändern möchten:

1. Öffnen Sie `VERSION.txt`
2. Ändern Sie die Versionsnummer (z.B. `2.0.0`)
3. Führen Sie `SYNC_DEV_TO_PRODUCTION.bat` aus (auch ohne Änderungen)
4. Die neue Version wird in allen Dateien aktualisiert

## 🎨 Versions-Schema

- **MAJOR** (erste Zahl): Große Änderungen, Breaking Changes
- **MINOR** (zweite Zahl): Neue Features, wird automatisch erhöht
- **PATCH** (dritte Zahl): Bugfixes (kann manuell erhöht werden)

**Beispiel:**
- `1.0.0` → `1.1.0` (neue Features)
- `1.1.0` → `1.2.0` (weitere Features)
- `2.0.0` → `2.1.0` (großes Update mit neuen Features)

