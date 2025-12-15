# Google Calendar Integration - Setup-Anleitung

Diese Anleitung erklärt, wie Sie die Bike Leasing Radar serverseitige Google Calendar Integration für den zentralen Kalender einrichten.

## Übersicht

Die App verwendet **einen zentralen Google Kalender** für alle Benutzer. Alle Mitarbeiter greifen auf denselben Kalender zu (z.B. "Ladenlokal Riegelsberg").

## Zwei Methoden zur Einrichtung

Es gibt **zwei Möglichkeiten**, die Google Calendar Integration einzurichten:

1. **Service Account (EMPFOHLEN - Einfachste Methode)** ⭐
   - Nur eine JSON-Datei herunterladen und fertig!
   - Kein Browser-Login, keine OAuth-Flows
   - Einmalige Einrichtung, dann dauerhaft aktiv

2. **OAuth 2.0 (Alternative)**
   - Für den Fall, dass Sie bereits OAuth-Credentials haben
   - Browser-Flow oder manuelle Token-Generierung

---

## 🎯 Methode 1: Service Account (EINFACHSTE Methode)

### Schritt 1: Google Cloud Console Setup

1. Gehen Sie zu [Google Cloud Console](https://console.cloud.google.com/)
2. Erstellen Sie ein neues Projekt oder wählen Sie ein bestehendes
3. Aktivieren Sie die **Google Calendar API**:
   - Gehen Sie zu "APIs & Services" > "Library"
   - Suchen Sie nach "Google Calendar API"
   - Klicken Sie auf "Enable"

### Schritt 2: Service Account erstellen

1. Gehen Sie zu "APIs & Services" > "Credentials"
2. Klicken Sie auf "Create Credentials" > "Service Account"
3. Geben Sie einen Namen ein (z.B. "bike-leasing-calendar")
4. Klicken Sie auf "Create and Continue"
5. Überspringen Sie optional "Grant this service account access to project"
6. Klicken Sie auf "Done"

### Schritt 3: Service Account Key herunterladen

1. Klicken Sie auf den neu erstellten Service Account
2. Gehen Sie zum Tab "Keys"
3. Klicken Sie auf "Add Key" > "Create new key"
4. Wählen Sie "JSON" als Format
5. Klicken Sie auf "Create"
6. Die JSON-Datei wird automatisch heruntergeladen

### Schritt 4: JSON-Datei ins Projekt legen

1. Benennen Sie die heruntergeladene Datei um zu: `service-account-key.json`
2. Legen Sie die Datei ins `backend/` Verzeichnis (wo auch `main.py` liegt)
3. Fertig! 🎉

### Schritt 5: Kalender mit Service Account teilen

Damit der Service Account auf Ihren Kalender zugreifen kann:

1. Öffnen Sie [Google Calendar](https://calendar.google.com)
2. Gehen Sie zu "Einstellungen" > "Kalender"
3. Klicken Sie auf den gewünschten Kalender
4. Scrollen Sie zu "Kalender freigeben"
5. Klicken Sie auf "Personen hinzufügen"
6. Geben Sie die **E-Mail-Adresse des Service Accounts** ein
   - Die E-Mail finden Sie in der JSON-Datei im Feld `"client_email"`
   - Format: `name@projekt-id.iam.gserviceaccount.com`
7. Wählen Sie die Berechtigung "Einstellungen ändern und freigeben" oder "Ereignisse ändern"
8. Klicken Sie auf "Senden"

### Schritt 6: Calendar ID setzen (optional)

1. In den Kalendereinstellungen finden Sie die **Kalender-ID**
2. Setzen Sie optional in `.env`:
   ```
   GOOGLE_CALENDAR_ID=ihre-kalender-id@group.calendar.google.com
   ```
   Oder lassen Sie `primary` als Standard (falls Sie den primären Kalender verwenden)

**Das war's!** Starten Sie den Server neu, und die Integration sollte funktionieren.

---

## Methode 2: OAuth 2.0 (Alternative)

> **Hinweis:** Diese Methode ist komplizierter als Service Account. Verwenden Sie Methode 1, wenn möglich!

### Schritt 1 (OAuth): Google Cloud Console Setup

1. Gehen Sie zu [Google Cloud Console](https://console.cloud.google.com/)
2. Erstellen Sie ein neues Projekt oder wählen Sie ein bestehendes
3. Aktivieren Sie die **Google Calendar API**:
   - Gehen Sie zu "APIs & Services" > "Library"
   - Suchen Sie nach "Google Calendar API"
   - Klicken Sie auf "Enable"

### Schritt 2 (OAuth): OAuth 2.0 Credentials erstellen

1. Gehen Sie zu "APIs & Services" > "Credentials"
2. Klicken Sie auf "Create Credentials" > "OAuth client ID"
3. Wählen Sie "Web application" als Application type
4. Fügen Sie **Authorized redirect URIs** hinzu:
   - `http://localhost:8000/calendar/oauth/callback` (für lokale Entwicklung)
   - `http://localhost:8001/calendar/oauth/callback` (falls Port 8001 verwendet wird)
   - Ihre Produktions-URL: `https://ihre-domain.de/calendar/oauth/callback` (für Produktion)
5. Speichern Sie die **Client ID** und **Client Secret**

**Hinweis:** Die Redirect-URI muss genau mit der URL übereinstimmen, auf der Ihr Server läuft!

### Schritt 3 (OAuth): Refresh Token generieren

**🎉 NEU: Einfacher Browser-Flow - Kein manuelles Kopieren mehr nötig!**

1. Stellen Sie sicher, dass Ihr Backend-Server läuft
2. Setzen Sie die Umgebungsvariablen `GOOGLE_CLIENT_ID` und `GOOGLE_CLIENT_SECRET` (siehe Schritt 5)
3. Öffnen Sie im Browser:
   ```
   http://localhost:8000/calendar/oauth/authorize
   ```
   (Ersetzen Sie `localhost:8000` durch Ihre Backend-URL, falls abweichend)
4. Sie werden zu Google weitergeleitet - melden Sie sich an
5. Gewähren Sie die Berechtigungen
6. Der Refresh Token wird **automatisch gespeichert** - fertig! ✨

**Alternativ: Manuelle Methode (falls Browser-Flow nicht funktioniert)**

### Option A: OAuth 2.0 Playground

1. Gehen Sie zu [OAuth 2.0 Playground](https://developers.google.com/oauthplayground/)
2. Klicken Sie rechts oben auf das Zahnrad-Symbol
3. Aktivieren Sie "Use your own OAuth credentials"
4. Geben Sie Ihre **Client ID** und **Client Secret** ein
5. Wählen Sie in der linken Liste "Calendar API v3"
6. Aktivieren Sie den Scope: `https://www.googleapis.com/auth/calendar`
7. Klicken Sie auf "Authorize APIs"
8. Melden Sie sich mit dem Google-Konto an, das den Kalender besitzt
9. Klicken Sie auf "Exchange authorization code for tokens"
10. Kopieren Sie den **Refresh Token** und fügen Sie ihn in die `.env` Datei ein

### Schritt 4 (OAuth): Calendar ID finden (optional)

1. Öffnen Sie [Google Calendar](https://calendar.google.com)
2. Gehen Sie zu "Einstellungen" > "Kalender"
3. Klicken Sie auf den gewünschten Kalender (z.B. "Ladenlokal Riegelsberg")
4. Scrollen Sie zu "Kalender-ID"
5. Kopieren Sie die **Calendar ID** (z.B. `your-calendar-id@group.calendar.google.com`)
   - Oder verwenden Sie `primary` für den primären Kalender des Kontos

### Schritt 5 (OAuth): Umgebungsvariablen setzen

**WICHTIG:** Setzen Sie mindestens `GOOGLE_CLIENT_ID` und `GOOGLE_CLIENT_SECRET`, bevor Sie den Browser-Flow starten!

Erstellen Sie eine `.env` Datei im `backend/` Verzeichnis oder setzen Sie die Umgebungsvariablen:

```bash
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_CALENDAR_ID=primary
# GOOGLE_REFRESH_TOKEN wird automatisch gespeichert (oder manuell setzen)
```

**Hinweis:** 
- `GOOGLE_REFRESH_TOKEN` wird automatisch in `.google_credentials.json` gespeichert, wenn Sie den Browser-Flow verwenden
- Falls Sie den Token manuell setzen möchten, fügen Sie ihn zur `.env` Datei hinzu
- `GOOGLE_CALENDAR_ID` ist optional (Standard: `primary`)

### Schritt 6 (OAuth): Status prüfen

Nach dem Browser-Flow können Sie den Status prüfen:

```
GET http://localhost:8000/calendar/oauth/status
```

Dies zeigt Ihnen, ob alles korrekt konfiguriert ist.

---

## Python-Pakete installieren

Falls noch nicht geschehen, installieren Sie die benötigten Pakete:

```bash
cd backend
pip install -r requirements.txt
```

Die folgenden Pakete werden benötigt:
- `google-api-python-client`
- `google-auth-httplib2`
- `google-auth-oauthlib`

## Testen

1. Starten Sie das Backend:
   ```bash
   python -m uvicorn main:app --reload
   ```

2. Prüfen Sie die Logs - Sie sollten sehen:
   ```
   Google Calendar Service initialized successfully
   ```

3. Testen Sie die API-Endpunkte:
   - `GET /calendar/events` - Liste aller Termine
   - `POST /calendar/events` - Neuen Termin erstellen

## Fehlerbehebung

### "Google Calendar credentials not configured"
- Prüfen Sie, ob alle Umgebungsvariablen gesetzt sind
- Prüfen Sie, ob die `.env` Datei im richtigen Verzeichnis liegt

### "Invalid credentials"
- Der Refresh Token könnte abgelaufen sein
- Generieren Sie einen neuen Refresh Token

### "Calendar not found"
- Prüfen Sie die Calendar ID
- Stellen Sie sicher, dass das verwendete Google-Konto Zugriff auf den Kalender hat

## Sicherheit

- **Niemals** die Credentials in Git committen
- Verwenden Sie `.env` Dateien und fügen Sie sie zu `.gitignore` hinzu
- In Produktion: Verwenden Sie sichere Umgebungsvariablen oder Secrets Management

## API-Endpunkte

Nach erfolgreicher Einrichtung stehen folgende Endpunkte zur Verfügung:

### OAuth-Setup (für einmalige Einrichtung):
- `GET /calendar/oauth/authorize` - Startet den Browser-OAuth-Flow (Anmeldung bei Google)
- `GET /calendar/oauth/callback` - Callback-Endpunkt (wird automatisch nach Anmeldung aufgerufen)
- `GET /calendar/oauth/status` - Zeigt den aktuellen Verbindungsstatus

### Calendar-Operationen (erfordern JWT-Authentifizierung):
- `GET /calendar/events` - Alle Termine abrufen
- `POST /calendar/events` - Neuen Termin erstellen
- `PUT /calendar/events/{event_id}` - Termin bearbeiten
- `DELETE /calendar/events/{event_id}` - Termin löschen
- `GET /calendar/events/upcoming` - Anstehende Termine

Alle Calendar-Operationen erfordern eine Authentifizierung (JWT Token).
Die OAuth-Endpunkte benötigen keine Authentifizierung, da sie nur für die einmalige Einrichtung verwendet werden.

