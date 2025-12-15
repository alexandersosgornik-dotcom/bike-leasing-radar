# Google Calendar - Problembehebung

## ✅ Was funktioniert:
- ✓ Service Account Key ist vorhanden und gültig
- ✓ Backend kann Events erstellen
- ✓ Backend kann Events abrufen
- ✓ Events sind im Backend sichtbar

## 🔍 Mögliche Probleme:

### 1. Service Account hat keinen Zugriff auf deinen primären Kalender

**Problem:** Events werden erstellt, aber du siehst sie nicht in Google Calendar.

**Lösung:**
1. Öffne https://calendar.google.com
2. Klicke auf das Zahnrad (Einstellungen) → **Einstellungen**
3. Gehe zu **Kalender teilen** (links in der Seitenleiste)
4. Klicke auf **Person hinzufügen**
5. Füge diese E-Mail hinzu:
   ```
   bike-leasing-calendar@animated-falcon-479516-n2.iam.gserviceaccount.com
   ```
6. Wähle Berechtigung: **Termine ändern** oder **Vollzugriff**
7. Klicke auf **Senden**

### 2. Events werden in einem anderen Kalender erstellt

**Problem:** Du verwendest möglicherweise einen anderen Kalender als "primary".

**Lösung:**
1. Öffne https://calendar.google.com
2. Gehe zu **Einstellungen** → **Kalender**
3. Klicke auf den gewünschten Kalender
4. Scrolle nach unten zu **Kalender-ID**
5. Kopiere die Kalender-ID (z.B. `deine-email@gmail.com` oder `xyz@group.calendar.google.com`)
6. Öffne `backend/.env` und füge hinzu:
   ```
   GOOGLE_CALENDAR_ID=deine-kalender-id@group.calendar.google.com
   ```
7. Starte den Backend-Server neu

### 3. Frontend zeigt keine Events an

**Problem:** Events werden erstellt, aber im Frontend nicht angezeigt.

**Prüfung:**
1. Öffne die Browser-Konsole (F12)
2. Gehe zur Registerkarte **Kalender** im Frontend
3. Prüfe die Konsole auf Fehler
4. Prüfe die **Network**-Registerkarte:
   - Suche nach `/calendar/events`
   - Prüfe, ob die Anfrage erfolgreich ist (Status 200)
   - Prüfe die Antwort-Daten

**Mögliche Ursachen:**
- Backend läuft nicht auf Port 8000
- CORS-Fehler
- Authentifizierungsfehler
- Falsche Zeitbereiche

### 4. Test-Event prüfen

**Test-Event wurde erstellt:**
- **Datum:** 4. Dezember 2025, 10:00-11:00 Uhr
- **Titel:** "TEST - Sichtbar im Frontend"
- **Kalender:** primary (dein primärer Kalender)

**Prüfe in Google Calendar:**
1. Öffne https://calendar.google.com
2. Gehe zum **4. Dezember 2025**
3. Suche nach "TEST - Sichtbar im Frontend"

**Falls nicht sichtbar:**
→ Service Account hat keinen Zugriff (siehe Lösung 1)

## 📋 Checkliste:

- [ ] Service Account E-Mail zum Kalender hinzugefügt
- [ ] Berechtigung "Termine ändern" oder "Vollzugriff" gewährt
- [ ] Backend-Server läuft (Port 8000)
- [ ] Frontend-Server läuft (Port 5173)
- [ ] Browser-Konsole zeigt keine Fehler
- [ ] Test-Event ist in Google Calendar sichtbar
- [ ] Test-Event ist im Frontend-Kalender sichtbar

## 🔧 Debug-Befehle:

### Backend-Test ausführen:
```bash
cd backend
python test_google_calendar.py
```

### Event-Sichtbarkeit testen:
```bash
cd backend
python test_event_visibility.py
```

### API direkt testen:
```bash
# Events abrufen
curl -H "Authorization: Bearer test" http://172.29.32.1:8000/calendar/events

# Event erstellen
curl -X POST -H "Authorization: Bearer test" -H "Content-Type: application/json" \
  -d '{"title":"Test","start":"2025-12-04T10:00:00Z","end":"2025-12-04T11:00:00Z"}' \
  http://172.29.32.1:8000/calendar/events
```

## 📞 Nächste Schritte:

1. **Prüfe zuerst:** Ist der Test-Event in Google Calendar sichtbar?
   - Wenn NEIN → Lösung 1 (Service Account Berechtigung)
   - Wenn JA → Weiter zu Schritt 2

2. **Prüfe Frontend:** Werden Events im Frontend angezeigt?
   - Öffne Browser-Konsole (F12)
   - Gehe zur Kalender-Ansicht
   - Prüfe Console-Logs und Network-Requests

3. **Prüfe Backend-Logs:** 
   - Backend-Terminal zeigt Debug-Ausgaben
   - Prüfe auf Fehlermeldungen

