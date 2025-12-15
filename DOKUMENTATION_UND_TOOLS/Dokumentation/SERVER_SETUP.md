# Server-Setup Anleitung

## Problem: Backend nicht erreichbar auf Server

Wenn das Tool auf einem Server läuft (z.B. `172.29.32.1:5173`) und das Backend nicht erreichbar ist, folge diesen Schritten:

### 1. Backend-URL konfigurieren

Das Frontend muss wissen, wo das Backend läuft. Es gibt zwei Möglichkeiten:

#### Option A: Automatisch (START_TOOL_AUTO.bat)
Die Datei `START_TOOL_AUTO.bat` erkennt automatisch die Server-IP und erstellt eine `.env`-Datei.

#### Option B: Manuell
Erstelle eine Datei `frontend/.env` mit folgendem Inhalt:
```
VITE_API_URL=http://172.29.32.1:8000
```
**WICHTIG:** Ersetze `172.29.32.1` mit deiner tatsächlichen Server-IP-Adresse!

### 2. Backend starten

Das Backend muss auf allen Interfaces lauschen (nicht nur localhost). Es wird bereits mit `--host 0.0.0.0` gestartet, was korrekt ist.

**Backend sollte erreichbar sein unter:** `http://172.29.32.1:8000`

### 3. CORS-Konfiguration

Das Backend ist bereits so konfiguriert, dass im Entwicklungsmodus alle Origins erlaubt sind. Das sollte funktionieren.

### 4. Testen

1. Starte das Tool mit `START_TOOL_AUTO.bat`
2. Öffne im Browser: `http://172.29.32.1:5173`
3. Öffne die Browser-Konsole (F12) und prüfe auf Fehler
4. Das Backend sollte unter `http://172.29.32.1:8000` erreichbar sein

### 5. Firewall prüfen

Falls das Backend immer noch nicht erreichbar ist:
- Prüfe, ob die Windows-Firewall Port 8000 blockiert
- Öffne Port 8000 in der Firewall für eingehende Verbindungen

### Troubleshooting

**Backend nicht erreichbar:**
- Prüfe, ob das Backend läuft (siehst du das Backend-Fenster?)
- Prüfe in der Browser-Konsole, welche URL das Frontend verwendet
- Teste manuell: `http://172.29.32.1:8000/api/health` im Browser

**CORS-Fehler:**
- Das Backend sollte im Entwicklungsmodus alle Origins erlauben
- Falls Probleme, setze `ENVIRONMENT=development` als Umgebungsvariable

**IP-Adresse ändern:**
- Wenn sich die Server-IP ändert, aktualisiere die `frontend/.env`-Datei
- Oder lösche die `.env`-Datei und starte `START_TOOL_AUTO.bat` erneut

