# Quick Fix: Backend nicht erreichbar bei Server-IP

## Problem
Das Frontend verwendet noch die alte Backend-URL (localhost) statt der Server-IP.

## Lösung

### Option 1: Kompletter Neustart (EMPFOHLEN)

1. **Schließe ALLE Fenster:**
   - Backend-Fenster schließen
   - Frontend-Fenster schließen
   - Browser-Tabs schließen

2. **Starte neu:**
   - Doppelklick auf `START_TOOL_AUTO.bat`

3. **Warte 10 Sekunden**, bis beide Server gestartet sind

4. **Öffne im Browser:**
   - `http://172.29.32.1:5173`
   - (NICHT localhost!)

### Option 2: Manuelle .env-Korrektur

Falls Option 1 nicht funktioniert:

1. **Öffne die Datei:** `frontend/.env`

2. **Sollte enthalten:**
   ```
   VITE_API_URL=http://172.29.32.1:8000
   ```

3. **Falls falsch, korrigiere zu:**
   ```
   VITE_API_URL=http://172.29.32.1:8000
   ```
   (Ersetze `172.29.32.1` mit deiner Server-IP)

4. **Frontend komplett neu starten:**
   - Frontend-Fenster schließen
   - Im Frontend-Verzeichnis: `npm run dev` neu starten

### Option 3: Browser-Konsole prüfen

1. **Öffne Browser-Entwicklertools:** F12

2. **Gehe zum Tab "Console"**

3. **Suche nach:**
   ```
   🔧 Backend-URL konfiguriert: ...
   ```

4. **Sollte zeigen:**
   ```
   🔧 Backend-URL konfiguriert: http://172.29.32.1:8000
   ```

5. **Falls es `localhost:8000` zeigt:**
   - Frontend wurde nicht neu gestartet
   - Oder .env-Datei wurde nicht geladen

### Warum funktioniert localhost?

Bei localhost funktioniert es, weil:
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:8000`
- Beide laufen auf demselben Rechner → direkte Verbindung

Bei Server-IP funktioniert es nicht, weil:
- Frontend: `http://172.29.32.1:5173` (lädt im Browser)
- Backend-URL im Frontend-Code: noch `localhost:8000` (alte Konfiguration)
- Browser versucht `localhost:8000` vom Client aus → nicht erreichbar

## Debug-Schritte

1. **Prüfe Backend läuft:**
   - Öffne: `http://172.29.32.1:8000/api/health`
   - Sollte zurückgeben: `{"status":"ok",...}`

2. **Prüfe Frontend verwendet richtige URL:**
   - Browser-Konsole (F12) → Console-Tab
   - Suche nach: `🔧 Backend-URL konfiguriert:`

3. **Prüfe .env-Datei:**
   - Öffne: `frontend/.env`
   - Sollte enthalten: `VITE_API_URL=http://172.29.32.1:8000`

## Wenn nichts hilft

1. **Lösche Browser-Cache:** Strg+Shift+Del
2. **Hard Reload:** Strg+Shift+R
3. **Frontend komplett neu starten** (Fenster schließen, neu starten)

