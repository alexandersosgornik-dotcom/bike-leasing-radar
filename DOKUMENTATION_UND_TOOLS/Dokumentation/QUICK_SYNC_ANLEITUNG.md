# 🚀 Schnellanleitung: Intelligentes Sync-System

## So funktioniert's

### Entwickeln in DEV-Umgebung

1. **DEV starten:** `QUICK_START_DEV.bat`
2. **Änderungen machen** in `bike-leasing-windows-DEV`
3. **Testen** auf http://192.168.1.29:5174

### Änderungen in Produktion übernehmen

1. **Einfach ausführen:** `SYNC_DEV_TO_PRODUCTION.bat`
   - ✅ Erkennt automatisch alle geänderten Dateien
   - ✅ Kopiert nur was geändert wurde
   - ✅ Erhöht Versionsnummer automatisch (1.0.0 → 1.1.0)
   - ✅ Aktualisiert Version in allen Dateien
2. **Produktions-Server neu starten**
3. **Fertig!** Die neue Version wird automatisch angezeigt

## ✨ Features

- **Intelligente Änderungserkennung:** Nur geänderte Dateien werden kopiert
- **Automatische Versionsverwaltung:** Versionsnummer erhöht sich automatisch
- **Version wird angezeigt:**
  - Im Login-Bildschirm
  - Im Header
  - In der API-Dokumentation

## 📋 Beispiel-Workflow

```
Tag 1:
  DEV: Änderungen an calendar.py
  DEV: Testen ✓
  Sync: calendar.py wird kopiert, Version wird 1.1.0
  PROD: Server neu starten, Version 1.1.0 läuft

Tag 2:
  DEV: Änderungen an App.jsx und calendar.py
  DEV: Testen ✓
  Sync: Beide Dateien werden kopiert, Version wird 1.2.0
  PROD: Server neu starten, Version 1.2.0 läuft
```

## ⚠️ Wichtig

- Versionsnummer wird **nur erhöht**, wenn tatsächlich Änderungen synchronisiert werden
- Falls keine Änderungen gefunden werden, passiert nichts
- Versionsnummer wird in DEV und PROD synchron gehalten

