# Login-Problem beheben

## Problem: Kann mich nicht einloggen mit "776" oder "admin"

### Lösung Schritt für Schritt:

#### 1. **Backend und Frontend komplett neu starten**

Das Frontend muss neu gestartet werden, damit die neue Backend-URL geladen wird!

1. **Alle laufenden Fenster schließen** (Backend + Frontend)
2. **`START_TOOL_AUTO.bat` neu starten**

#### 2. **Prüfe, ob die .env-Datei erstellt wurde**

Die Datei `frontend/.env` sollte existieren und folgendes enthalten:
```
VITE_API_URL=http://172.29.32.1:8000
```
(Ersetze `172.29.32.1` mit deiner tatsächlichen Server-IP)

**WICHTIG:** Falls die Datei nicht existiert oder die falsche IP enthält:
- Löse die Datei `frontend/.env` falls vorhanden
- Starte `START_TOOL_AUTO.bat` erneut
- Oder erstelle sie manuell mit dem korrekten Inhalt

#### 3. **Browser-Konsole öffnen (F12)**

1. Öffne die Browser-Entwicklertools (F12)
2. Gehe zum Tab "Console"
3. Versuche dich einzuloggen
4. **Prüfe die Fehlermeldungen:**
   - "Backend nicht erreichbar" → Backend läuft nicht oder falsche URL
   - "Simple login is disabled" → Vereinfachtes Login ist deaktiviert
   - "Failed to fetch" → Netzwerkproblem oder falsche Backend-URL

#### 4. **Backend-URL manuell testen**

Öffne im Browser:
```
http://172.29.32.1:8000/api/health
```

Sollte zurückgeben:
```json
{"status":"ok","version":"2.0.0","database":"connected"}
```

Falls nicht erreichbar:
- Backend läuft nicht oder Firewall blockiert Port 8000

#### 5. **Login-Endpunkt direkt testen**

Teste den Login-Endpunkt direkt:
```
http://172.29.32.1:8000/auth/login-simple
```

Mit POST-Request und Body:
```json
{
  "employee_id": "776"
}
```

Oder verwende einen API-Tester (Postman, curl, etc.)

#### 6. **Vereinfachtes Login aktivieren**

Falls der Fehler "Simple login is disabled" erscheint:

**Im Backend-Fenster prüfen:**
- Sollte zeigen: `ENVIRONMENT=development`
- Falls nicht, setze als Umgebungsvariable: `ENVIRONMENT=development`

**Oder starte das Backend manuell mit:**
```cmd
set ENVIRONMENT=development
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

#### 7. **Browser-Cache leeren**

Falls nichts hilft:
- Strg+Shift+R (Hard Reload)
- Oder: Browser-Cache komplett leeren

### Automatische Benutzer-Erstellung

Das vereinfachte Login erstellt automatisch Benutzer, wenn sie nicht existieren:
- **"776"** → Normaler Benutzer (wird automatisch erstellt)
- **"admin"** → Admin-Benutzer (wird automatisch erstellt mit Admin-Rechten)

### Wenn es immer noch nicht funktioniert:

1. **Prüfe die Backend-Logs** im Backend-Fenster
2. **Prüfe die Browser-Konsole** (F12) für Fehlermeldungen
3. **Prüfe die Netzwerk-Tab** im Browser (F12 → Network) um zu sehen, welche Requests fehlschlagen

