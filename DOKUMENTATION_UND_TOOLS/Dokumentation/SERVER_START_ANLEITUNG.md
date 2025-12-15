# Server Start-Anleitung

## 🚀 Schnellstart

**Verwenden Sie `START_TOOL_AUTO.bat`** - das startet automatisch Backend UND Frontend mit der richtigen Konfiguration!

1. Doppelklick auf `START_TOOL_AUTO.bat`
2. Warten Sie, bis beide Fenster geöffnet sind
3. Der Browser öffnet sich automatisch

## 📋 Manueller Start (falls Auto-Start nicht funktioniert)

### Schritt 1: Backend starten

1. Öffnen Sie ein neues CMD-Fenster
2. Navigieren Sie zum Projektordner:
   ```
   cd "C:\Users\Alexander Sosgornik\Desktop\bike-leasing-windows"
   ```
3. Aktivieren Sie die virtuelle Umgebung:
   ```
   venv\Scripts\activate.bat
   ```
4. Wechseln Sie ins Backend-Verzeichnis:
   ```
   cd backend
   ```
5. Starten Sie das Backend:
   ```
   python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
   ```

### Schritt 2: Frontend starten (in neuem Fenster)

1. Öffnen Sie ein **neues** CMD-Fenster
2. Navigieren Sie zum Frontend-Ordner:
   ```
   cd "C:\Users\Alexander Sosgornik\Desktop\bike-leasing-windows\frontend"
   ```
3. Starten Sie das Frontend:
   ```
   npm run dev
   ```

### Schritt 3: Backend-URL konfigurieren

Die Backend-URL muss in `frontend/.env` stehen. Ihre IP-Adresse ist: **192.168.1.29**

Erstellen Sie die Datei `frontend/.env` mit diesem Inhalt:
```
VITE_API_URL=http://192.168.1.29:8000
```

**WICHTIG:** Nach Änderung der .env-Datei muss das Frontend neu gestartet werden!

## 🔧 Probleme beheben

### Backend nicht erreichbar

1. **Prüfen Sie, ob Backend läuft:**
   - Sehen Sie ein CMD-Fenster mit "Uvicorn running on http://0.0.0.0:8000"?
   - Falls nicht: Starten Sie das Backend (siehe oben)

2. **Prüfen Sie den Port:**
   ```
   netstat -ano | findstr :8000
   ```
   - Falls Port 8000 belegt ist, wird automatisch Port 8001 verwendet
   - Passen Sie dann die .env-Datei entsprechend an: `VITE_API_URL=http://192.168.1.29:8001`

3. **Testen Sie die Backend-Verbindung:**
   - Führen Sie `TEST_BACKEND_CONNECTION.bat` aus
   - Öffnen Sie im Browser: `http://192.168.1.29:8000/api/health`

### Frontend zeigt falsche Backend-URL

1. Prüfen Sie die Datei `frontend/.env`
2. Stellen Sie sicher, dass die IP-Adresse Ihrer lokalen IP entspricht (192.168.1.29)
3. Starten Sie das Frontend neu

### Port bereits belegt

Wenn Port 8000 bereits belegt ist:
1. Schließen Sie alle Backend-Fenster
2. Führen Sie `STOP_SERVER.bat` aus, um alle Prozesse zu beenden
3. Starten Sie erneut mit `START_TOOL_AUTO.bat`

## 🌐 Netzwerkzugriff

Damit andere Computer im Netzwerk auf die Anwendung zugreifen können:

1. **Backend:** Muss mit `--host 0.0.0.0` gestartet werden (Standard in START_TOOL_AUTO.bat)
2. **Windows Firewall:** Port 8000 und 5173 müssen erlaubt sein
3. **Frontend:** Nutzer öffnen: `http://192.168.1.29:5173`

## 📝 URLs

- **Frontend:** http://192.168.1.29:5173 (oder http://localhost:5173)
- **Backend:** http://192.168.1.29:8000 (oder http://localhost:8000)
- **API Docs:** http://192.168.1.29:8000/docs


