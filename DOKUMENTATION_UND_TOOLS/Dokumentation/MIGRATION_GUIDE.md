# Datenbank-Migrations-Anleitung

## Übersicht

Das Backend-Datenbankmodell wurde erweitert, um alle Felder zu unterstützen, die das Frontend benötigt. Die Anzahl der Felder wurde von **8 auf 30+ Felder** erweitert.

## Neue Felder

### Kundeninformationen
- `kundennummer` - Eindeutige Kundennummer
- `kunde` - Kundenname
- `unternehmen` - Firmenname
- `telefon` - Telefonnummer
- `email` - E-Mail-Adresse
- `ort` - Wohnort
- `plz` - Postleitzahl

### Vertragsinformationen
- `start` - Vertragsbeginn (Format: YYYY-MM-DD)
- `ende` - Vertragsende (Format: YYYY-MM-DD)
- `leasingrate` - Monatliche Leasingrate
- `anbieter` - Leasinganbieter

### Fahrradinformationen
- `produkt` - Produktbezeichnung
- `marke` - Fahrradmarke
- `fahrradtyp` - Typ des Fahrrads (E-Bike, Mountainbike, etc.)
- `rahmennummer` - Eindeutige Rahmennummer

### Service & Termine
- `service_termin` - Geplanter Service-Termin
- `geschaetzter_aufwand` - Geschätzter Zeitaufwand in Stunden
- `geschaetzte_kosten` - Geschätzte Kosten in Euro
- `service_budget` - Verfügbares Service-Budget
- `letzte_inspektion` - Datum der letzten Inspektion

### Beratungstermin
- `beratungstermin_datum` - Datum und Uhrzeit des Beratungstermins
- `beratungstermin_erinnerung` - Erinnerungseinstellung (1_day, 3_days, 1_week)

### Workflow
- `mitarbeiter` - Zugewiesener Mitarbeiter (employee_id)
- `notizen` - Freitextfeld für Notizen
- `historie` - JSON-Array mit vollständiger Änderungshistorie

## Migrations-Schritte

### Für neue Installationen

Wenn Sie das System neu installieren, werden die Tabellen automatisch mit allen Feldern erstellt.

### Für bestehende Installationen

**WICHTIG:** Die Migration löscht alle bestehenden Daten! Erstellen Sie vorher ein Backup!

#### Schritt 1: Backup erstellen (falls Daten vorhanden)

```bash
# PostgreSQL Backup
pg_dump -U postgres -d bike_leasing_db > backup_$(date +%Y%m%d).sql
```

#### Schritt 2: Migration ausführen

```bash
cd backend
python migrate_database.py
```

Das Skript wird:
1. Eine Sicherheitsabfrage anzeigen
2. Alte Tabellen löschen
3. Neue Tabellen mit allen Feldern erstellen

#### Schritt 3: Admin-Benutzer neu anlegen

```bash
python init_users.py
```

#### Schritt 4: Backend neu starten

```bash
# Zurück zum Hauptverzeichnis
cd ..
# Backend starten
START.bat
```

## Feldmapping Frontend ↔ Backend

| Frontend-Feld | Backend-Feld | Typ |
|--------------|--------------|-----|
| OrderID | order_id | String |
| Kundennummer | kundennummer | String |
| Kunde | kunde | String |
| Unternehmen | unternehmen | String |
| Telefon | telefon | String |
| Email | email | String |
| Ort | ort | String |
| PLZ | plz | String |
| Start | start | String |
| Ende | ende | String |
| Leasingrate | leasingrate | Float |
| Anbieter | anbieter | String |
| Produkt | produkt | String |
| Marke | marke | String |
| Fahrradtyp | fahrradtyp | String |
| Rahmennummer | rahmennummer | String |
| ServiceTermin | service_termin | String |
| GeschaetzterAufwand | geschaetzter_aufwand | String |
| GeschaetzteKosten | geschaetzte_kosten | String |
| ServiceBudget | service_budget | Float |
| LetzteInspektion | letzte_inspektion | String |
| BeratungsterminDatum | beratungstermin_datum | String |
| BeratungsterminErinnerung | beratungstermin_erinnerung | String |
| Status | status | String |
| Mitarbeiter | mitarbeiter | String |
| Notizen | notizen | Text |
| Historie | historie | JSON |

## Hinweise

- **JSON-Feld `historie`**: Speichert ein Array von Objekten mit `ts`, `user`, `status`, `note`
- **Datumsfelder**: Werden als Strings gespeichert (YYYY-MM-DD oder ISO-Format)
- **Eindeutige Felder**: `order_id` und `rahmennummer` sind unique und indiziert
- **Indizierte Felder**: `kundennummer`, `kunde`, `status` für schnellere Suchen

## Fehlerbehebung

### Problem: "relation already exists"
**Lösung:** Führen Sie das Migrations-Skript erneut aus, es löscht alte Tabellen automatisch.

### Problem: "column does not exist"
**Lösung:** Stellen Sie sicher, dass die Migration erfolgreich durchgeführt wurde.

### Problem: Frontend zeigt Fehler beim Speichern
**Lösung:** Überprüfen Sie die Browser-Konsole und Backend-Logs auf Feldnamen-Unterschiede.
