from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
import os
import logging
import traceback
import json
from dotenv import load_dotenv

# #region agent log
def _debug_log(location, message, data=None, hypothesis_id="A"):
    try:
        log_entry = {
            "id": f"log_{int(__import__('time').time())}_{os.urandom(4).hex()}",
            "timestamp": int(__import__('time').time() * 1000),
            "location": location,
            "message": message,
            "data": data or {},
            "sessionId": "debug-session",
            "runId": "run1",
            "hypothesisId": hypothesis_id
        }
        with open(r"c:\Users\Alexander Sosgornik\Desktop\bike-leasing-windows\.cursor\debug.log", "a", encoding="utf-8") as f:
            f.write(json.dumps(log_entry, ensure_ascii=False) + "\n")
    except:
        pass
# #endregion agent log

# #region agent log
_debug_log("main.py:9", "Backend startet - Module werden importiert", {"python_executable": os.sys.executable, "cwd": os.getcwd()}, "A")
# #endregion agent log

# Lade .env Datei
env_path = os.path.join(os.path.dirname(__file__), '.env')
# #region agent log
_debug_log("main.py:12", ".env Datei wird geladen", {"env_path": env_path, "exists": os.path.exists(env_path)}, "G")
# #endregion agent log
if os.path.exists(env_path):
    load_dotenv(env_path)
    logger = logging.getLogger(__name__)
    logger.info(f"✓ .env Datei geladen von: {env_path}")
    # #region agent log
    _debug_log("main.py:16", ".env Datei erfolgreich geladen", {"DATABASE_URL_set": bool(os.getenv("DATABASE_URL")), "ENVIRONMENT": os.getenv("ENVIRONMENT")}, "G")
    # #endregion agent log

# Logger konfigurieren
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Versionsnummer aus VERSION.txt laden
VERSION_FILE = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'VERSION.txt')
VERSION = "1.0.0"
if os.path.exists(VERSION_FILE):
    try:
        with open(VERSION_FILE, 'r', encoding='utf-8') as f:
            VERSION = f.read().strip()
    except:
        pass

app = FastAPI(
    title="Bike Leasing Radar API",
    description="Backend-API für die Bike-Leasing-Radar-Anwendung",
    version=VERSION
)

# CORS-Konfiguration aus Umgebungsvariablen
# Standard: localhost für Entwicklung
allowed_origins_str = os.getenv("ALLOWED_ORIGINS", "")
is_development = os.getenv("ENVIRONMENT", "development") == "development"

# Im Entwicklungsmodus: Erlaube alle Origins (flexibel für Server-Setup)
if is_development:
    # Im Development-Modus alle Origins erlauben
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],  # Alle Origins erlauben
        allow_credentials=False,  # Muss False sein wenn allow_origins=["*"]
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],  # Explizit OPTIONS erlauben
        allow_headers=["*"],
        expose_headers=["*"],
        max_age=3600,  # Cache Preflight-Requests für 1 Stunde
    )
    print(f"\n{'='*80}")
    print(f"CORS-Konfiguration (Entwicklungsmodus - ALLE Origins erlaubt)")
    print(f"Methoden: GET, POST, PUT, DELETE, OPTIONS, PATCH")
    print(f"{'='*80}\n")
else:
    # Produktionsmodus: Nur spezifische Origins erlauben
    if allowed_origins_str:
        allowed_origins = [origin.strip() for origin in allowed_origins_str.split(",")]
    else:
        allowed_origins = ["http://localhost:5173", "http://localhost:4173"]
    
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
        allow_headers=["*"],
        expose_headers=["*"],
        max_age=3600,
    )
    print(f"\n{'='*80}")
    print(f"CORS-Konfiguration (Produktionsmodus):")
    print(f"Erlaubte Origins: {allowed_origins}")
    print(f"{'='*80}\n")

# Router importieren mit Fehlerbehandlung
# #region agent log
_debug_log("main.py:83", "Starte Router-Import", {}, "F")
# #endregion agent log
try:
    from routers import auth, admin, calendar, data
    # #region agent log
    _debug_log("main.py:85", "Router-Module erfolgreich importiert", {"auth": bool(auth), "admin": bool(admin), "calendar": bool(calendar), "data": bool(data)}, "F")
    # #endregion agent log

    app.include_router(auth.router)
    app.include_router(admin.router)
    app.include_router(calendar.router)
    app.include_router(data.router)
    logger.info("✓ Alle Router erfolgreich geladen")
    # #region agent log
    _debug_log("main.py:90", "Alle Router erfolgreich registriert", {}, "F")
    # #endregion agent log
except Exception as e:
    logger.error(f"✗ Fehler beim Laden der Router: {e}")
    logger.error(traceback.format_exc())
    # #region agent log
    _debug_log("main.py:92", "Fehler beim Laden der Router", {"error": str(e), "traceback": traceback.format_exc()}, "F")
    # #endregion agent log
    # Versuche Router einzeln zu laden
    try:
        from routers import auth
        app.include_router(auth.router)
        logger.info("✓ Auth-Router geladen")
    except:
        pass
    try:
        from routers import admin
        app.include_router(admin.router)
        logger.info("✓ Admin-Router geladen")
    except:
        pass
    try:
        from routers import calendar
        app.include_router(calendar.router)
        logger.info("✓ Calendar-Router geladen")
    except Exception as cal_error:
        logger.warning(f"Calendar-Router konnte nicht geladen werden: {cal_error}")
    try:
        from routers import data
        app.include_router(data.router)
        logger.info("✓ Data-Router geladen")
    except:
        pass


@app.on_event("startup")
def ensure_database_schema():
    """
    Stellt sicher, dass die SQLite-Datenbank bzw. die konfigurierte Datenbank
    beim Start die notwendigen Tabellen besitzt.
    """
    # #region agent log
    _debug_log("main.py:121", "Startup-Event gestartet - Datenbank wird initialisiert", {}, "D")
    # #endregion agent log
    try:
        from database import Base, engine  # Lokaler Import, um Zyklen zu vermeiden
        # #region agent log
        _debug_log("main.py:128", "Database-Modul importiert", {"DATABASE_URL": os.getenv("DATABASE_URL", "not_set")[:50] + "..." if os.getenv("DATABASE_URL") else "not_set"}, "D")
        # #endregion agent log
        import models  # noqa: F401  # Registriert die Modelle bei SQLAlchemy
        
        Base.metadata.create_all(bind=engine)
        logger.info("✓ Datenbank-Schema erfolgreich initialisiert")
        # #region agent log
        _debug_log("main.py:132", "Datenbank-Schema erfolgreich initialisiert", {}, "D")
        # #endregion agent log
    except Exception as e:
        logger.error(f"✗ Fehler bei Datenbank-Initialisierung: {e}")
        logger.error(traceback.format_exc())
        # #region agent log
        _debug_log("main.py:134", "Fehler bei Datenbank-Initialisierung", {"error": str(e), "error_type": type(e).__name__, "traceback": traceback.format_exc()[:500]}, "D")
        # #endregion agent log
        # Server startet trotzdem, aber ohne Datenbank-Funktionalität

@app.get("/api/health")
def health():
    """Health-Check-Endpunkt für Monitoring und Load Balancer."""
    try:
        from database import engine
        # Prüfe Datenbank-Verbindung
        with engine.connect() as conn:
            conn.execute("SELECT 1")
        db_status = "connected"
    except Exception as e:
        logger.warning(f"Datenbank-Verbindung fehlgeschlagen: {e}")
        db_status = "disconnected"
    
    return {
        "status": "ok",
        "version": "2.0.0",
        "database": db_status
    }


# Globale Exception Handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Fängt alle unerwarteten Exceptions ab"""
    logger.error(f"Unerwarteter Fehler in {request.url.path}: {exc}")
    logger.error(traceback.format_exc())
    return JSONResponse(
        status_code=500,
        content={
            "detail": "Ein unerwarteter Fehler ist aufgetreten",
            "error_type": type(exc).__name__,
            "path": str(request.url.path)
        }
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Handler für Validierungsfehler"""
    logger.warning(f"Validierungsfehler in {request.url.path}: {exc.errors()}")
    return JSONResponse(
        status_code=422,
        content={
            "detail": exc.errors(),
            "body": exc.body
        }
    )

@app.get("/")
def index():
    """Root-Endpunkt mit Informationen zur API."""
    return {
        "message": "Bike Leasing Radar Backend is running",
        "version": "2.0.0",
        "docs": "/docs",
        "health": "/api/health"
    }

@app.options("/api/test")
@app.get("/api/test")
def test_get():
    """Test-Endpunkt zum Prüfen von GET-Requests."""
    return {
        "status": "ok",
        "message": "GET-Request erfolgreich"
    }

@app.options("/api/test")
@app.post("/api/test")
def test_post():
    """Test-Endpunkt zum Prüfen von POST-Requests und CORS."""
    return {
        "status": "ok",
        "message": "POST-Request erfolgreich",
        "cors": "funktioniert"
    }

@app.options("/auth/login-simple")
async def options_login_simple():
    """OPTIONS-Handler für CORS Preflight bei /auth/login-simple"""
    return {}

if __name__ == "__main__":
    import uvicorn
    
    # Server-Konfiguration aus Umgebungsvariablen
    host = os.getenv("BACKEND_HOST", "0.0.0.0")
    port = int(os.getenv("BACKEND_PORT", "8000"))
    # #region agent log
    _debug_log("main.py:220", "Uvicorn wird gestartet", {"host": host, "port": port}, "E")
    # #endregion agent log
    
    try:
        uvicorn.run(
            app,
            host=host,
            port=port,
            log_level="info"
        )
    except Exception as e:
        # #region agent log
        _debug_log("main.py:227", "Fehler beim Starten von Uvicorn", {"error": str(e), "error_type": type(e).__name__, "traceback": traceback.format_exc()[:500]}, "E")
        # #endregion agent log
        raise
