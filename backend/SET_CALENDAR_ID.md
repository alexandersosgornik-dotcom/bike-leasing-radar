# Kalender-ID für "Verkauf Riegelsberg" setzen

## Problem
Der Backend verwendet aktuell den Kalender "primary", aber du möchtest Events im Kalender "Verkauf Riegelsberg" erstellen.

## Lösung: Kalender-ID in .env setzen

### Schritt 1: Finde die Kalender-ID

1. Öffne https://calendar.google.com
2. Klicke auf das **Zahnrad-Symbol** (⚙️) → **"Einstellungen"**
3. Klicke auf **"Kalender"** in der linken Seitenleiste
4. Klicke auf **"Verkauf Riegelsberg"**
5. Scrolle nach unten zu **"Kalender-ID"**
6. Kopiere die Kalender-ID (sieht aus wie eine E-Mail-Adresse)

**Wahrscheinliche Kalender-ID:** `ladenlokal-riegelsberg@wecycle.de`

### Schritt 2: Setze die Kalender-ID in backend/.env

1. Öffne die Datei `backend/.env`
2. Finde die Zeile:
   ```
   # GOOGLE_CALENDAR_ID=ihre-kalender-id@group.calendar.google.com
   ```
3. Entferne das `#` am Anfang und setze die Kalender-ID:
   ```
   GOOGLE_CALENDAR_ID=ladenlokal-riegelsberg@wecycle.de
   ```
   (Ersetze mit deiner tatsächlichen Kalender-ID, falls sie anders ist)

4. Speichere die Datei

### Schritt 3: Backend-Server neu starten

1. Stoppe den Backend-Server (falls er läuft)
2. Starte den Backend-Server neu
3. Erstelle einen Test-Termin im Frontend
4. Prüfe, ob der Termin im Kalender "Verkauf Riegelsberg" erscheint

## Test

Nach dem Neustart sollte im Backend-Log stehen:
```
Calendar ID: ladenlokal-riegelsberg@wecycle.de
```

Falls nicht, prüfe die .env Datei nochmal.

