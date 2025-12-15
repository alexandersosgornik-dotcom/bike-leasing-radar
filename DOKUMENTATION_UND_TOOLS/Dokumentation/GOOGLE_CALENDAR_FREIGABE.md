# Google Kalender Freigabe - Anleitung

## Problem
Events werden zwar erstellt, erscheinen aber nicht in deinem Google Kalender, weil der Service Account keinen Zugriff auf deinen Hauptkalender hat.

## Lösung: Kalender freigeben

### Schritt 1: Öffne Google Kalender
1. Gehe zu https://calendar.google.com
2. Stelle sicher, dass du mit dem richtigen Google-Konto angemeldet bist

### Schritt 2: Kalender-Einstellungen öffnen
1. Klicke auf das **Zahnrad-Symbol** (⚙️) oben rechts
2. Wähle **"Einstellungen"**

### Schritt 3: Hauptkalender freigeben
1. Scrolle nach unten zu **"Kalender teilen"**
2. Klicke auf **"Kalender hinzufügen"** oder **"Person hinzufügen"**
3. Gib diese E-Mail-Adresse ein:
   ```
   bike-leasing-calendar@animated-falcon-479516-n2.iam.gserviceaccount.com
   ```
4. Wähle die Berechtigung: **"Termine ändern"** oder **"Vollzugriff"**
5. Klicke auf **"Senden"** oder **"Speichern"**

### Schritt 4: Alternative - Spezifischen Kalender verwenden
Falls du einen spezifischen Kalender (nicht den Hauptkalender) verwenden möchtest:

1. Gehe zu **"Einstellungen"** → **"Kalender"**
2. Klicke auf den gewünschten Kalender
3. Scrolle nach unten zu **"Kalender-ID"**
4. Kopiere die Kalender-ID (sieht aus wie eine E-Mail-Adresse)
5. Öffne `backend/.env` und füge hinzu:
   ```
   GOOGLE_CALENDAR_ID=deine-kalender-id@group.calendar.google.com
   ```
6. Starte den Backend-Server neu

### Schritt 5: Testen
1. Erstelle einen Test-Termin im Frontend
2. Prüfe, ob der Termin in deinem Google Kalender erscheint
3. Falls nicht, warte 1-2 Minuten (Google braucht manchmal etwas Zeit)

## Wichtige Hinweise

- **Service Account E-Mail**: `bike-leasing-calendar@animated-falcon-479516-n2.iam.gserviceaccount.com`
- **Berechtigung**: Mindestens "Termine ändern" (empfohlen: "Vollzugriff")
- **Aktueller Kalender**: `primary` (Hauptkalender)

## Troubleshooting

### Events erscheinen immer noch nicht
1. Prüfe, ob die E-Mail-Adresse korrekt eingegeben wurde (ohne Leerzeichen)
2. Prüfe, ob die Berechtigung "Termine ändern" oder höher gesetzt ist
3. Warte 2-3 Minuten und aktualisiere den Kalender
4. Prüfe, ob Events im Backend-Log erstellt werden (siehe Backend-Konsole)

### "Zugriff verweigert" Fehler
- Stelle sicher, dass der Service Account Zugriff auf den Kalender hat
- Prüfe, ob die Kalender-ID korrekt ist (falls ein spezifischer Kalender verwendet wird)

### Events erscheinen im falschen Kalender
- Prüfe, welcher Kalender in `backend/.env` als `GOOGLE_CALENDAR_ID` gesetzt ist
- Standard ist `primary` (Hauptkalender)

