# Analyse: Frontend-Felder vs. Backend-Datenbankmodell

## Aktuelles Backend-Modell (models.py)

### Dataset-Tabelle
- id
- title
- status
- is_locked
- locked_at
- locked_by_user_id
- created_at
- updated_at

## Frontend-Felder (aus ContractDrawer.jsx)

### Identifikation
- **OrderID** ✅ (könnte `id` sein)
- **Kundennummer** ❌ FEHLT

### Kundeninformationen
- **Kunde** ❌ FEHLT (könnte `title` sein, aber zu allgemein)
- **Unternehmen** ❌ FEHLT
- **Telefon** ❌ FEHLT
- **Email** ❌ FEHLT
- **Ort** ❌ FEHLT
- **PLZ** ❌ FEHLT

### Vertragsinformationen
- **Start** ❌ FEHLT (Vertragsbeginn)
- **Ende** ❌ FEHLT (Vertragsende)
- **Leasingrate** ❌ FEHLT
- **Anbieter** ❌ FEHLT

### Fahrradinformationen
- **Produkt** ❌ FEHLT
- **Marke** ❌ FEHLT
- **Fahrradtyp** ❌ FEHLT
- **Rahmennummer** ❌ FEHLT

### Service & Termine
- **ServiceTermin** ❌ FEHLT
- **GeschaetzterAufwand** ❌ FEHLT
- **GeschaetzteKosten** ❌ FEHLT
- **ServiceBudget** ❌ FEHLT
- **LetzteInspektion** ❌ FEHLT
- **BeratungsterminDatum** ❌ FEHLT
- **BeratungsterminErinnerung** ❌ FEHLT

### Workflow & Status
- **Status** ✅ (vorhanden)
- **Mitarbeiter** ❌ FEHLT (zugewiesener Mitarbeiter)
- **Notizen** ❌ FEHLT
- **Historie** ❌ FEHLT (JSON-Array mit Änderungshistorie)

## Zusammenfassung

**Vorhandene Felder:** 2-3 (id/OrderID, status, locked_by_user_id könnte Mitarbeiter sein)
**Fehlende Felder:** ~25 Felder

Das aktuelle Datenbankmodell ist ein minimales Grundgerüst und enthält nicht die meisten Felder, die das Frontend benötigt.
