"""
Error Handler für robustes Backend-Management
Fängt Fehler ab und verhindert Server-Abstürze
"""
import logging
import traceback
from functools import wraps
from fastapi import Request, HTTPException
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError

# Logger konfigurieren
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def safe_import(module_name, fallback=None):
    """
    Sicherer Import mit Fallback bei Fehlern
    """
    try:
        return __import__(module_name)
    except Exception as e:
        logger.warning(f"Fehler beim Import von {module_name}: {e}")
        if fallback:
            return fallback
        return None


def catch_exceptions(func):
    """
    Decorator zum Abfangen von Exceptions in Endpoints
    """
    @wraps(func)
    async def wrapper(*args, **kwargs):
        try:
            return await func(*args, **kwargs)
        except HTTPException:
            # HTTPExceptions werden weitergegeben
            raise
        except Exception as e:
            logger.error(f"Fehler in {func.__name__}: {e}")
            logger.error(traceback.format_exc())
            return JSONResponse(
                status_code=500,
                content={
                    "detail": f"Interner Serverfehler: {str(e)}",
                    "error_type": type(e).__name__
                }
            )
    return wrapper


async def global_exception_handler(request: Request, exc: Exception):
    """
    Globaler Exception Handler für unerwartete Fehler
    """
    logger.error(f"Unerwarteter Fehler: {exc}")
    logger.error(traceback.format_exc())
    
    return JSONResponse(
        status_code=500,
        content={
            "detail": "Ein unerwarteter Fehler ist aufgetreten",
            "error_type": type(exc).__name__,
            "path": str(request.url)
        }
    )


async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """
    Handler für Validierungsfehler
    """
    logger.warning(f"Validierungsfehler: {exc.errors()}")
    return JSONResponse(
        status_code=422,
        content={
            "detail": exc.errors(),
            "body": exc.body
        }
    )


def check_service_health(service_name, check_func):
    """
    Prüft die Gesundheit eines Services
    """
    try:
        result = check_func()
        if result:
            logger.info(f"✓ {service_name} ist gesund")
            return True
        else:
            logger.warning(f"⚠ {service_name} hat Probleme")
            return False
    except Exception as e:
        logger.error(f"✗ {service_name} Fehler: {e}")
        return False

