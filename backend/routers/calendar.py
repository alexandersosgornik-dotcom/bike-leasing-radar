from typing import Annotated, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.responses import RedirectResponse, HTMLResponse
from pydantic import BaseModel, Field
from datetime import datetime
from auth import get_current_active_user
from models import User
from services.google_calendar import get_calendar_service
import os
import json
from google_auth_oauthlib.flow import Flow

router = APIRouter(
    prefix="/calendar",
    tags=["Google Calendar Integration"],
)

# --- Pydantic Schemas für Kalender-Events ---

class CalendarEventBase(BaseModel):
    title: str = Field(..., description="Titel des Termins")
    description: Optional[str] = Field(None, description="Beschreibung des Termins")
    start: datetime = Field(..., description="Startzeit (ISO 8601 Format)")
    end: datetime = Field(..., description="Endzeit (ISO 8601 Format)")
    contract_id: Optional[str] = Field(None, description="OrderID des zugehörigen Vertrags")
    customer_name: Optional[str] = Field(None, description="Name des Kunden")
    attendees: Optional[List[str]] = Field(None, description="Liste der E-Mail-Adressen der Teilnehmer")

class CalendarEventCreate(CalendarEventBase):
    pass

class CalendarEventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    start: Optional[datetime] = None
    end: Optional[datetime] = None
    contract_id: Optional[str] = None
    customer_name: Optional[str] = None

class CalendarEvent(BaseModel):
    id: str = Field(..., description="Google Calendar Event ID")
    title: str = Field(..., description="Titel des Termins")
    description: Optional[str] = None
    start: str = Field(..., description="Startzeit (ISO 8601 Format)")
    end: str = Field(..., description="Endzeit (ISO 8601 Format)")
    html_link: Optional[str] = Field(None, description="Link zum Event im Google Kalender")
    contract_id: Optional[str] = None
    customer_name: Optional[str] = None
    attendees: Optional[List[str]] = None

# --- Endpunkte ---

@router.get("/events", response_model=List[CalendarEvent])
def get_calendar_events(
    time_min: Optional[datetime] = None,
    time_max: Optional[datetime] = None,
    max_results: int = 250,
    current_user: Annotated[User, Depends(get_current_active_user)] = None
):
    """
    Ruft alle Termine aus dem zentralen Google Kalender ab.
    
    Args:
        time_min: Startzeit für die Abfrage (optional)
        time_max: Endzeit für die Abfrage (optional)
        max_results: Maximale Anzahl von Ergebnissen
    """
    try:
        service = get_calendar_service()
        events = service.get_events(time_min=time_min, time_max=time_max, max_results=max_results)
        
        # Konvertiere zu CalendarEvent Schema
        result = []
        for event in events:
            result.append(CalendarEvent(
                id=event['id'],
                title=event['title'],
                description=event.get('description'),
                start=event['start'],
                end=event['end'],
                html_link=event.get('html_link'),
                contract_id=event.get('contract_id'),
                customer_name=event.get('customer_name'),
                attendees=event.get('attendees', [])
            ))
        
        return result
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Fehler beim Abrufen der Kalender-Events: {str(e)}"
        )

@router.post("/events", response_model=CalendarEvent, status_code=status.HTTP_201_CREATED)
def create_calendar_event(
    event: CalendarEventCreate,
    current_user: Annotated[User, Depends(get_current_active_user)]
):
    """
    Erstellt einen neuen Termin im zentralen Google Kalender.
    Alle Mitarbeiter greifen auf denselben Kalender zu.
    """
    try:
        service = get_calendar_service()
        
        if not service.service:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Google Calendar Service ist nicht konfiguriert. Bitte prüfen Sie die Umgebungsvariablen."
            )
        
        # Debug: Logge Event-Daten
        import logging
        logger = logging.getLogger(__name__)
        logger.info(f"Erstelle Kalender-Event: title={event.title}, start={event.start}, end={event.end}, calendar_id={service.calendar_id}")
        
        created_event = service.create_event(
            title=event.title,
            description=event.description,
            start=event.start,
            end=event.end,
            contract_id=event.contract_id,
            customer_name=event.customer_name,
            attendees=event.attendees
        )
        
        if not created_event:
            logger.error("create_event hat None zurückgegeben")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Fehler beim Erstellen des Kalender-Events: Service hat keinen Event zurückgegeben"
            )
        
        logger.info(f"Event erfolgreich erstellt: {created_event.get('id')}")
        
        return CalendarEvent(
            id=created_event['id'],
            title=created_event['title'],
            description=created_event.get('description'),
            start=created_event['start'],
            end=created_event['end'],
            html_link=created_event.get('html_link'),
            contract_id=created_event.get('contract_id'),
            customer_name=created_event.get('customer_name'),
            attendees=created_event.get('attendees', [])
        )
    except HTTPException:
        raise
    except Exception as e:
        import logging
        import traceback
        logger = logging.getLogger(__name__)
        logger.error(f"Fehler beim Erstellen des Kalender-Events: {e}")
        logger.error(traceback.format_exc())
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Fehler beim Erstellen des Kalender-Events: {str(e)}"
        )

@router.put("/events/{event_id}", response_model=CalendarEvent)
def update_calendar_event(
    event_id: str,
    event: CalendarEventUpdate,
    current_user: Annotated[User, Depends(get_current_active_user)]
):
    """
    Aktualisiert einen bestehenden Termin im zentralen Google Kalender.
    """
    try:
        service = get_calendar_service()
        
        if not service.service:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Google Calendar Service ist nicht konfiguriert."
            )
        
        updated_event = service.update_event(
            event_id=event_id,
            title=event.title,
            description=event.description,
            start=event.start,
            end=event.end,
            contract_id=event.contract_id,
            customer_name=event.customer_name
        )
        
        if not updated_event:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Event mit ID {event_id} nicht gefunden"
            )
        
        return CalendarEvent(
            id=updated_event['id'],
            title=updated_event['title'],
            description=updated_event.get('description'),
            start=updated_event['start'],
            end=updated_event['end'],
            html_link=updated_event.get('html_link'),
            contract_id=updated_event.get('contract_id'),
            customer_name=updated_event.get('customer_name'),
            attendees=updated_event.get('attendees', [])
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Fehler beim Aktualisieren des Kalender-Events: {str(e)}"
        )

@router.delete("/events/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_calendar_event(
    event_id: str,
    current_user: Annotated[User, Depends(get_current_active_user)]
):
    """
    Löscht einen Termin aus dem zentralen Google Kalender.
    """
    try:
        service = get_calendar_service()
        
        if not service.service:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Google Calendar Service ist nicht konfiguriert."
            )
        
        success = service.delete_event(event_id)
        
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Event mit ID {event_id} nicht gefunden"
            )
        
        return None
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Fehler beim Löschen des Kalender-Events: {str(e)}"
        )

@router.get("/events/upcoming", response_model=List[CalendarEvent])
def get_upcoming_events(
    days: int = 7,
    current_user: Annotated[User, Depends(get_current_active_user)] = None
):
    """
    Ruft anstehende Termine aus dem zentralen Google Kalender ab.
    
    Args:
        days: Anzahl der Tage in die Zukunft (Standard: 7)
    """
    try:
        from datetime import timedelta
        
        time_min = datetime.utcnow()
        time_max = time_min + timedelta(days=days)
        
        service = get_calendar_service()
        events = service.get_events(time_min=time_min, time_max=time_max)
        
        result = []
        for event in events:
            result.append(CalendarEvent(
                id=event['id'],
                title=event['title'],
                description=event.get('description'),
                start=event['start'],
                end=event['end'],
                html_link=event.get('html_link'),
                contract_id=event.get('contract_id'),
                customer_name=event.get('customer_name'),
                attendees=event.get('attendees', [])
            ))
        
        return result
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Fehler beim Abrufen der anstehenden Events: {str(e)}"
        )

# --- OAuth 2.0 Setup-Endpunkte für einfache Browser-Anmeldung ---

# Google OAuth 2.0 Scopes
SCOPES = ['https://www.googleapis.com/auth/calendar']

# Pfad zur Credentials-Datei
CREDENTIALS_FILE = os.path.join(os.path.dirname(os.path.dirname(__file__)), '.google_credentials.json')

def _get_oauth_flow(request: Request) -> Flow:
    """Erstellt einen OAuth Flow mit korrekten Redirect-URLs."""
    client_id = os.getenv("GOOGLE_CLIENT_ID")
    client_secret = os.getenv("GOOGLE_CLIENT_SECRET")
    
    if not client_id or not client_secret:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="GOOGLE_CLIENT_ID und GOOGLE_CLIENT_SECRET müssen in den Umgebungsvariablen gesetzt sein."
        )
    
    # Bestimme die Redirect-URL basierend auf der aktuellen Request-URL
    scheme = request.url.scheme
    host = request.url.hostname
    port = request.url.port
    
    if port:
        redirect_uri = f"{scheme}://{host}:{port}/calendar/oauth/callback"
    else:
        redirect_uri = f"{scheme}://{host}/calendar/oauth/callback"
    
    flow = Flow.from_client_config(
        {
            "web": {
                "client_id": client_id,
                "client_secret": client_secret,
                "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                "token_uri": "https://oauth2.googleapis.com/token",
                "redirect_uris": [redirect_uri]
            }
        },
        scopes=SCOPES,
        redirect_uri=redirect_uri
    )
    
    return flow

@router.get("/oauth/authorize")
async def oauth_authorize(request: Request):
    """
    Startet den OAuth-Flow. Öffnen Sie diese URL im Browser, um sich anzumelden.
    Nach der Anmeldung wird automatisch der Refresh Token gespeichert.
    """
    try:
        flow = _get_oauth_flow(request)
        
        authorization_url, state = flow.authorization_url(
            access_type='offline',
            include_granted_scopes='true',
            prompt='consent'  # Stellt sicher, dass ein Refresh Token zurückgegeben wird
        )
        
        # Leite direkt zum Google-Login weiter
        return RedirectResponse(url=authorization_url)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Fehler beim Starten des OAuth-Flows: {str(e)}"
        )

@router.get("/oauth/callback")
async def oauth_callback(request: Request, code: Optional[str] = None, error: Optional[str] = None):
    """
    Callback-Endpunkt für OAuth. Wird automatisch nach der Google-Anmeldung aufgerufen.
    Speichert den Refresh Token automatisch.
    """
    if error:
        error_html = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <title>Google Calendar - Fehler</title>
            <meta charset="utf-8">
            <style>
                body {{ font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px; }}
                .error {{ background: #fee; border: 2px solid #fcc; padding: 20px; border-radius: 5px; }}
            </style>
        </head>
        <body>
            <div class="error">
                <h1>❌ Fehler bei der Anmeldung</h1>
                <p>Fehler: {error}</p>
                <p><a href="/calendar/oauth/authorize">Erneut versuchen</a></p>
            </div>
        </body>
        </html>
        """
        return HTMLResponse(content=error_html, status_code=400)
    
    if not code:
        error_html = """
        <!DOCTYPE html>
        <html>
        <head>
            <title>Google Calendar - Fehler</title>
            <meta charset="utf-8">
            <style>
                body {{ font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px; }}
                .error {{ background: #fee; border: 2px solid #fcc; padding: 20px; border-radius: 5px; }}
            </style>
        </head>
        <body>
            <div class="error">
                <h1>❌ Fehler</h1>
                <p>Kein Autorisierungscode erhalten.</p>
                <p><a href="/calendar/oauth/authorize">Erneut versuchen</a></p>
            </div>
        </body>
        </html>
        """
        return HTMLResponse(content=error_html, status_code=400)
    
    try:
        flow = _get_oauth_flow(request)
        
        # Token gegen Authorization Code eintauschen
        flow.fetch_token(code=code)
        credentials = flow.credentials
        
        if not credentials.refresh_token:
            error_html = """
            <!DOCTYPE html>
            <html>
            <head>
                <title>Google Calendar - Fehler</title>
                <meta charset="utf-8">
                <style>
                    body { font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px; }
                    .error { background: #fee; border: 2px solid #fcc; padding: 20px; border-radius: 5px; }
                </style>
            </head>
            <body>
                <div class="error">
                    <h1>❌ Kein Refresh Token erhalten</h1>
                    <p>Bitte stellen Sie sicher, dass Sie beim Login "Zugriff gewähren" ausgewählt haben.</p>
                    <p><a href="/calendar/oauth/authorize">Erneut versuchen</a></p>
                </div>
            </body>
            </html>
            """
            return HTMLResponse(content=error_html, status_code=400)
        
        # Speichere Credentials in Datei
        credentials_data = {
            'refresh_token': credentials.refresh_token,
            'client_id': os.getenv("GOOGLE_CLIENT_ID"),
            'client_secret': os.getenv("GOOGLE_CLIENT_SECRET"),
            'token_uri': 'https://oauth2.googleapis.com/token'
        }
        
        with open(CREDENTIALS_FILE, 'w') as f:
            json.dump(credentials_data, f, indent=2)
        
        # Setze auch als Umgebungsvariable (für aktuellen Prozess)
        os.environ['GOOGLE_REFRESH_TOKEN'] = credentials.refresh_token
        
        # Service wird beim nächsten Aufruf automatisch neu initialisiert
        
        success_html = """
        <!DOCTYPE html>
        <html>
        <head>
            <title>Google Calendar - Erfolgreich</title>
            <meta charset="utf-8">
            <style>
                body { font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px; background: #f5f5f5; }
                .success { background: #efe; border: 2px solid #cfc; padding: 30px; border-radius: 5px; text-align: center; }
                h1 { color: #2d7a2d; }
                .info { background: white; padding: 15px; margin-top: 20px; border-radius: 5px; text-align: left; }
                code { background: #f0f0f0; padding: 2px 6px; border-radius: 3px; }
            </style>
        </head>
        <body>
            <div class="success">
                <h1>✅ Google Calendar erfolgreich verbunden!</h1>
                <p>Ihr Refresh Token wurde gespeichert. Die Google Calendar Integration ist jetzt aktiv.</p>
                
                <div class="info">
                    <h3>Nächste Schritte:</h3>
                    <ol>
                        <li>Die Credentials wurden in <code>.google_credentials.json</code> gespeichert.</li>
                        <li>Starten Sie den Server neu, falls nötig.</li>
                        <li>Die Calendar-API-Endpunkte sind jetzt verfügbar.</li>
                    </ol>
                </div>
                
                <p style="margin-top: 20px;">
                    <a href="/docs" style="display: inline-block; background: #4285f4; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">API-Dokumentation öffnen</a>
                </p>
            </div>
        </body>
        </html>
        """
        return HTMLResponse(content=success_html)
        
    except Exception as e:
        error_html = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <title>Google Calendar - Fehler</title>
            <meta charset="utf-8">
            <style>
                body {{ font-family: Arial, sans-serif; max-width: 600px; margin: 50px auto; padding: 20px; }}
                .error {{ background: #fee; border: 2px solid #fcc; padding: 20px; border-radius: 5px; }}
            </style>
        </head>
        <body>
            <div class="error">
                <h1>❌ Fehler beim Speichern</h1>
                <p>Fehler: {str(e)}</p>
                <p><a href="/calendar/oauth/authorize">Erneut versuchen</a></p>
            </div>
        </body>
        </html>
        """
        return HTMLResponse(content=error_html, status_code=500)

@router.get("/oauth/status")
def oauth_status():
    """
    Zeigt den aktuellen Status der Google Calendar Verbindung.
    """
    client_id = os.getenv("GOOGLE_CLIENT_ID")
    client_secret = os.getenv("GOOGLE_CLIENT_SECRET")
    refresh_token = os.getenv("GOOGLE_REFRESH_TOKEN")
    
    # Prüfe auch ob Credentials-Datei existiert
    has_credentials_file = os.path.exists(CREDENTIALS_FILE)
    
    if has_credentials_file and not refresh_token:
        # Lade Refresh Token aus Datei
        try:
            with open(CREDENTIALS_FILE, 'r') as f:
                creds = json.load(f)
                refresh_token = creds.get('refresh_token')
        except:
            pass
    
    try:
        service = get_calendar_service()
        is_configured = service.service is not None
    except:
        is_configured = False
    
    return {
        "client_id_configured": bool(client_id),
        "client_secret_configured": bool(client_secret),
        "refresh_token_configured": bool(refresh_token),
        "credentials_file_exists": has_credentials_file,
        "service_initialized": is_configured,
        "status": "configured" if is_configured else "not_configured"
    }
