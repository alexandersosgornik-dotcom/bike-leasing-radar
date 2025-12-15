image.png# Server-Management & Stabilität

## Problem
Bei der Integration neuer Features hängt sich der Server oft auf oder stürzt ab.

## Lösung
Wir haben mehrere Verbesserungen implementiert, um Server-Abstürze zu vermeiden:

### 1. Robuste Startup-Scripts

#### `START_ROBUST.bat`
- Prüft Backend-Abhängigkeiten vor dem Start
- Startet Server mit Auto-Reload (`--reload`)
- Zeigt detaillierte Fehlermeldungen
- Server startet auch bei Teilfehlern

#### `START_ALL_ROBUST.bat`
- Startet Backend UND Frontend in separaten Fenstern
- Beide Server laufen unabhängig voneinander
- Ein Server-Absturz beeinflusst den anderen nicht

### 2. Verbesserte Fehlerbehandlung im Backend

#### `backend/main.py`
- **Router-Import mit Fallback**: Wenn ein Router nicht geladen werden kann, werden die anderen trotzdem geladen
- **Datenbank-Initialisierung**: Fehler werden geloggt, aber der Server startet trotzdem
- **Globale Exception Handler**: Fangen alle unerwarteten Fehler ab
- **Detailliertes Logging**: Alle Fehler werden geloggt

#### Features:
- ✅ Router werden einzeln geladen (falls einer fehlschlägt)
- ✅ Datenbank-Fehler stoppen den Server nicht
- ✅ Alle Exceptions werden abgefangen und geloggt
- ✅ Health-Check zeigt Datenbank-Status

### 3. Best Practices für neue Features

#### Beim Hinzufügen neuer Features:

1. **Router-Import prüfen**:
   ```python
   try:
       from routers import new_feature
       app.include_router(new_feature.router)
   except Exception as e:
       logger.warning(f"Neues Feature konnte nicht geladen werden: {e}")
   ```

2. **Fehlerbehandlung in Endpoints**:
   ```python
   @router.get("/endpoint")
   async def my_endpoint():
       try:
           # Code hier
           return {"status": "ok"}
       except Exception as e:
           logger.error(f"Fehler: {e}")
           raise HTTPException(status_code=500, detail=str(e))
   ```

3. **Dependencies prüfen**:
   - Neue Python-Pakete in `requirements.txt` hinzufügen
   - Vor dem Start: `pip install -r requirements.txt`

4. **Health-Check erweitern**:
   ```python
   @app.get("/api/health")
   def health():
       # Prüfe neue Services
       new_service_status = check_new_service()
       return {
           "status": "ok",
           "new_service": new_service_status
       }
   ```

### 4. Server starten

#### Option 1: Nur Backend (robust)
```bash
START_ROBUST.bat
```

#### Option 2: Backend + Frontend (beide robust)
```bash
START_ALL_ROBUST.bat
```

#### Option 3: Manuell
```bash
# Backend
cd backend
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload

# Frontend (separates Terminal)
cd frontend
npm run dev
```

### 5. Fehlerdiagnose

#### Server hängt sich auf?
1. Prüfe die Logs im Terminal
2. Prüfe `/api/health` Endpoint: `http://localhost:8000/api/health`
3. Prüfe welche Router geladen wurden (siehe Logs)

#### Server startet nicht?
1. Prüfe Python-Version: `python --version`
2. Prüfe Dependencies: `pip install -r requirements.txt`
3. Prüfe Import-Fehler in den Logs

#### Frontend kann Backend nicht erreichen?
1. Prüfe ob Backend läuft: `http://localhost:8000/api/health`
2. Prüfe CORS-Einstellungen in `backend/main.py`
3. Prüfe Firewall-Einstellungen

### 6. Monitoring

#### Health-Check verwenden:
```bash
curl http://localhost:8000/api/health
```

#### Erwartete Antwort:
```json
{
  "status": "ok",
  "version": "2.0.0",
  "database": "connected"
}
```

### 7. Auto-Reload

Der Server läuft mit `--reload` Flag:
- Änderungen an Python-Dateien werden automatisch erkannt
- Server startet automatisch neu
- **WICHTIG**: Bei Syntax-Fehlern stürzt der Server ab, aber zeigt die Fehlermeldung

## Zusammenfassung

✅ **Robuste Startup-Scripts** - Prüfen Abhängigkeiten vor dem Start
✅ **Fehlerbehandlung** - Server stürzt nicht bei Teilfehlern
✅ **Detailliertes Logging** - Alle Fehler werden geloggt
✅ **Auto-Reload** - Änderungen werden automatisch übernommen
✅ **Health-Checks** - Server-Status kann überprüft werden

**Tipp**: Verwenden Sie immer `START_ROBUST.bat` oder `START_ALL_ROBUST.bat` für stabile Server-Starts!

