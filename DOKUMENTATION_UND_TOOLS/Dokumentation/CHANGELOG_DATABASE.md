# Changelog - Datenbank-Erweiterung

## Version 2.0 - Vollständige Feldunterstützung

**Datum:** 20. November 2025

### Zusammenfassung

Das Datenbankmodell wurde umfassend erweitert, um alle vom Frontend benötigten Felder zu unterstützen. Dies behebt das Problem, dass viele Frontend-Funktionen keine entsprechenden Datenbankfelder hatten.

### Statistik

- **Vorher:** 8 Felder im Dataset-Model
- **Nachher:** 30+ Felder im Dataset-Model
- **Neue Felder:** 25+
- **Geänderte Dateien:** 4

### Geänderte Dateien

#### 1. `backend/models.py`
**Änderungen:**
- Hinzugefügt: `JSON` Import für Historie-Feld
- Hinzugefügt: `Float` Import für numerische Felder
- Hinzugefügt: `Text` Import für lange Textfelder
- Umbenannt: `title` → `kunde` (semantisch korrekter)
- Neu: 25+ Felder für Kunden, Verträge, Fahrräder, Service, Termine

**Neue Felder-Kategorien:**
- Kundeninformationen (7 Felder)
- Vertragsinformationen (4 Felder)
- Fahrradinformationen (4 Felder)
- Service & Termine (5 Felder)
- Beratungstermin (2 Felder)
- Workflow (3 Felder)

#### 2. `backend/schemas.py`
**Änderungen:**
- Erweitert: `DatasetBase` mit allen neuen Feldern
- Neu: `DatasetUpdate` Schema für partielle Updates
- Alle Felder als `Optional` für flexible Updates
- Standardwerte für `status` und `beratungstermin_erinnerung`

#### 3. `backend/routers/data.py`
**Änderungen:**
- Geändert: `update_dataset` verwendet jetzt `DatasetUpdate` statt `DatasetCreate`
- Verbessert: Nur übergebene Felder werden aktualisiert (`exclude_unset=True`)

#### 4. Neue Dateien
- `backend/migrate_database.py` - Migrations-Skript
- `MIGRATION_GUIDE.md` - Ausführliche Migrations-Anleitung
- `FIELD_ANALYSIS.md` - Analyse der fehlenden Felder
- `CHANGELOG_DATABASE.md` - Diese Datei

### Technische Details

#### Datentypen

| Typ | Verwendung | Beispiele |
|-----|-----------|-----------|
| String | Text, IDs, Datumsangaben | kunde, order_id, start |
| Float | Dezimalzahlen | leasingrate, service_budget |
| Text | Lange Texte | notizen |
| JSON | Strukturierte Daten | historie |
| Boolean | Ja/Nein-Werte | is_locked |
| DateTime | Zeitstempel | created_at, updated_at |

#### Indizes

Folgende Felder sind indiziert für schnellere Suchen:
- `order_id` (unique)
- `kundennummer`
- `kunde`
- `rahmennummer` (unique)
- `status`

### Migration

**Für neue Installationen:**
Keine Migration erforderlich. Die Tabellen werden automatisch mit allen Feldern erstellt.

**Für bestehende Installationen:**
```bash
cd backend
python migrate_database.py
python init_users.py
```

**WARNUNG:** Die Migration löscht alle bestehenden Daten!

### Breaking Changes

- **Feldname geändert:** `title` → `kunde`
- **Schema geändert:** `DatasetCreate` enthält jetzt alle Felder
- **Neues Schema:** `DatasetUpdate` für Updates

### Kompatibilität

#### Frontend
Das Frontend ist bereits auf die neuen Feldnamen vorbereitet und funktioniert nach der Migration ohne Änderungen.

#### API
Die API-Endpunkte bleiben gleich:
- `POST /data/` - Datensatz erstellen
- `GET /data/` - Alle Datensätze abrufen
- `PUT /data/{dataset_id}` - Datensatz aktualisieren
- `POST /data/{dataset_id}/lock` - Datensatz sperren
- `POST /data/{dataset_id}/unlock` - Datensatz entsperren

### Nächste Schritte

1. **Migration durchführen** (siehe MIGRATION_GUIDE.md)
2. **Backend testen** mit erweiterten Feldern
3. **Frontend testen** mit vollständiger Datenbank-Anbindung
4. **Daten importieren** (falls vorhanden)

### Bekannte Probleme

Keine bekannten Probleme.

### Zukünftige Verbesserungen

- [ ] Alembic-Migrationen für produktionsreife Upgrades
- [ ] Validierung für Datumsfelder
- [ ] Automatische Berechnung von Vertragsende basierend auf Start + Laufzeit
- [ ] Erinnerungssystem für Beratungstermine
- [ ] Volltextsuche über alle Felder
