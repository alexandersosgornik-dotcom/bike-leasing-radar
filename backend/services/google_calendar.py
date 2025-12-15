"""
Google Calendar Service für serverseitige Kalender-Integration.
Verwendet einen zentralen Kalender für alle Benutzer.
"""
import os
from datetime import datetime, timedelta, timezone
from typing import List, Optional, Dict, Any
from google.oauth2.credentials import Credentials
from google.oauth2 import service_account
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from google.auth.transport.requests import Request as GoogleRequest
import json

# Google Calendar API Scopes
SCOPES = ['https://www.googleapis.com/auth/calendar']

# Pfade zu Credentials-Dateien
CREDENTIALS_FILE = os.path.join(os.path.dirname(os.path.dirname(__file__)), '.google_credentials.json')
SERVICE_ACCOUNT_FILE = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'service-account-key.json')

class GoogleCalendarService:
    """Service für Google Calendar API mit zentralem Kalender."""
    
    def __init__(self):
        self.client_id = os.getenv("GOOGLE_CLIENT_ID")
        self.client_secret = os.getenv("GOOGLE_CLIENT_SECRET")
        self.refresh_token = os.getenv("GOOGLE_REFRESH_TOKEN")
        self.service_account_file = os.getenv("GOOGLE_SERVICE_ACCOUNT_FILE", SERVICE_ACCOUNT_FILE)
        self.calendar_id = os.getenv("GOOGLE_CALENDAR_ID", "primary")
        self.service = None
        
        # Lade Credentials aus Datei, falls nicht als Umgebungsvariablen gesetzt
        if not self.refresh_token and os.path.exists(CREDENTIALS_FILE):
            try:
                with open(CREDENTIALS_FILE, 'r') as f:
                    creds_data = json.load(f)
                    if not self.refresh_token:
                        self.refresh_token = creds_data.get('refresh_token')
                    if not self.client_id:
                        self.client_id = creds_data.get('client_id')
                    if not self.client_secret:
                        self.client_secret = creds_data.get('client_secret')
                    # Setze auch als Umgebungsvariablen für diesen Prozess
                    if self.refresh_token:
                        os.environ['GOOGLE_REFRESH_TOKEN'] = self.refresh_token
                    if self.client_id:
                        os.environ['GOOGLE_CLIENT_ID'] = self.client_id
                    if self.client_secret:
                        os.environ['GOOGLE_CLIENT_SECRET'] = self.client_secret
            except Exception as e:
                print(f"WARNING: Konnte Credentials-Datei nicht laden: {e}")
        
        self._initialize_service()
    
    def _initialize_service(self):
        """Initialisiert den Google Calendar Service mit Service Account oder OAuth."""
        creds = None
        
        # Methode 1: Service Account (EINFACHSTE Methode - nur JSON-Datei!)
        service_account_path = self.service_account_file
        if os.path.exists(service_account_path):
            try:
                creds = service_account.Credentials.from_service_account_file(
                    service_account_path,
                    scopes=SCOPES
                )
                print("✓ Google Calendar Service Account geladen")
            except Exception as e:
                print(f"WARNING: Konnte Service Account Datei nicht laden: {e}")
        
        # Methode 2: OAuth mit Refresh Token (falls kein Service Account)
        if not creds and all([self.client_id, self.client_secret, self.refresh_token]):
            try:
                from google.auth.transport.requests import Request as GoogleRequest
                
                # Erstelle Credentials aus Refresh Token
                creds = Credentials(
                    token=None,
                    refresh_token=self.refresh_token,
                    token_uri="https://oauth2.googleapis.com/token",
                    client_id=self.client_id,
                    client_secret=self.client_secret,
                    scopes=SCOPES
                )
                
                # Token aktualisieren (falls nötig)
                if not creds.valid:
                    if creds.expired and creds.refresh_token:
                        creds.refresh(GoogleRequest())
                
                print("✓ Google Calendar OAuth Credentials geladen")
            except Exception as e:
                print(f"WARNING: Konnte OAuth Credentials nicht laden: {e}")
                creds = None
        
        # Service erstellen
        if creds:
            try:
                self.service = build('calendar', 'v3', credentials=creds)
                print("✓ Google Calendar Service erfolgreich initialisiert")
            except Exception as e:
                print(f"ERROR: Failed to initialize Google Calendar Service: {e}")
                import traceback
                traceback.print_exc()
                self.service = None
        else:
            print("WARNING: Google Calendar credentials not configured. Calendar features will be disabled.")
            print("  Verwenden Sie einen Service Account (service-account-key.json) oder OAuth Credentials.")
            self.service = None
    
    def _refresh_credentials(self):
        """Aktualisiert die Credentials falls nötig."""
        if not self.service:
            self._initialize_service()
        elif self.service:
            # Prüfe ob Credentials abgelaufen sind und aktualisiere sie
            try:
                creds = self.service._http.credentials if hasattr(self.service, '_http') else None
                if creds and creds.expired and creds.refresh_token:
                    creds.refresh(GoogleRequest())
            except Exception as e:
                print(f"Warning: Could not refresh credentials: {e}")
                # Versuche Service neu zu initialisieren
                self._initialize_service()
    
    def get_events(
        self, 
        time_min: Optional[datetime] = None,
        time_max: Optional[datetime] = None,
        max_results: int = 250
    ) -> List[Dict[str, Any]]:
        """
        Ruft Events aus dem Kalender ab.
        
        Args:
            time_min: Startzeit für die Abfrage (optional)
            time_max: Endzeit für die Abfrage (optional)
            max_results: Maximale Anzahl von Ergebnissen
        
        Returns:
            Liste von Event-Dictionaries
        """
        if not self.service:
            return []
        
        try:
            self._refresh_credentials()
            
            # Standard: nächste 30 Tage
            if not time_min:
                time_min = datetime.utcnow()
            if not time_max:
                time_max = time_min + timedelta(days=30)
            
            # Konvertiere zu UTC und formatiere korrekt für Google Calendar API
            # Google Calendar API erwartet RFC3339 Format: YYYY-MM-DDTHH:MM:SSZ
            def format_utc_time(dt: datetime) -> str:
                """Konvertiert datetime zu UTC und formatiert als RFC3339."""
                # Wenn datetime timezone-aware ist, konvertiere zu UTC
                if dt.tzinfo is not None:
                    dt = dt.astimezone(timezone.utc)
                # Stelle sicher, dass es UTC ist (naive datetime wird als UTC behandelt)
                # Formatiere ohne Zeitzone-Offset und füge 'Z' hinzu
                return dt.strftime('%Y-%m-%dT%H:%M:%S') + 'Z'
            
            time_min_str = format_utc_time(time_min)
            time_max_str = format_utc_time(time_max)
            
            events_result = self.service.events().list(
                calendarId=self.calendar_id,
                timeMin=time_min_str,
                timeMax=time_max_str,
                maxResults=max_results,
                singleEvents=True,
                orderBy='startTime'
            ).execute()
            
            events = events_result.get('items', [])
            
            print(f"📅 Google Calendar API: {len(events)} Events gefunden für Zeitraum {time_min.isoformat()} bis {time_max.isoformat()}")
            if events:
                print(f"📅 Erste Events: {[e.get('summary', 'Kein Titel') for e in events[:3]]}")
            
            # Konvertiere zu vereinfachtem Format
            result = []
            for event in events:
                result.append(self._format_event(event))
            
            print(f"📅 Formatiert: {len(result)} Events zurückgegeben")
            return result
        except HttpError as e:
            print(f"ERROR: Google Calendar API error: {e}")
            return []
        except Exception as e:
            print(f"ERROR: Unexpected error in get_events: {e}")
            return []
    
    def create_event(
        self,
        title: str,
        start: datetime,
        end: datetime,
        description: Optional[str] = None,
        contract_id: Optional[str] = None,
        customer_name: Optional[str] = None,
        attendees: Optional[List[str]] = None
    ) -> Optional[Dict[str, Any]]:
        """
        Erstellt ein neues Event im Kalender.
        
        Args:
            title: Titel des Events
            description: Beschreibung
            start: Startzeit (kann UTC oder naive datetime sein)
            end: Endzeit (kann UTC oder naive datetime sein)
            contract_id: Optional: OrderID des Vertrags
            customer_name: Optional: Name des Kunden
            attendees: Optional: Liste von E-Mail-Adressen
        
        Returns:
            Event-Dictionary oder None bei Fehler
        """
        if not self.service:
            return None
        
        try:
            self._refresh_credentials()
            
            # Das Frontend sendet jetzt lokale Zeit ohne Zeitzone (z.B. "2025-12-04T09:00:00")
            # Diese wird von FastAPI als naive datetime geparst
            # Wir behandeln sie als lokale Zeit in Europe/Berlin
            def to_berlin_time_str(dt: datetime) -> str:
                """Konvertiert datetime zu Europe/Berlin Zeit und gibt ISO-String zurück."""
                # Wenn datetime timezone-aware ist, entferne Zeitzone-Info
                # (Das Frontend sendet jetzt keine timezone-aware datetime mehr)
                if dt.tzinfo is not None:
                    dt_local = dt.replace(tzinfo=None)
                else:
                    # Naive datetime: Behandle als lokale Zeit (Europe/Berlin)
                    dt_local = dt
                # Formatiere ohne Zeitzone-Info für Google Calendar API
                # Google Calendar interpretiert es dann als Europe/Berlin Zeit (wegen timeZone Parameter)
                return dt_local.strftime('%Y-%m-%dT%H:%M:%S')
            
            start_str = to_berlin_time_str(start)
            end_str = to_berlin_time_str(end)
            
            print(f"📅 Event-Zeiten: Start={start_str}, End={end_str} (Europe/Berlin)")
            
            # Event-Daten zusammenstellen
            event_data = {
                'summary': title,
                'description': description or '',
                'start': {
                    'dateTime': start_str,
                    'timeZone': 'Europe/Berlin',
                },
                'end': {
                    'dateTime': end_str,
                    'timeZone': 'Europe/Berlin',
                },
            }
            
            # Erweiterte Felder hinzufügen
            if contract_id or customer_name:
                extended_props = {}
                if contract_id:
                    extended_props['contract_id'] = contract_id
                if customer_name:
                    extended_props['customer_name'] = customer_name
                event_data['extendedProperties'] = {
                    'private': extended_props
                }
            
            # Teilnehmer hinzufügen
            # WICHTIG: Service Accounts können keine Teilnehmer einladen ohne Domain-Wide Delegation
            # Daher ignorieren wir attendees für Service Accounts
            if attendees:
                print(f"⚠ WARNUNG: Service Accounts können keine Teilnehmer einladen.")
                print(f"   Teilnehmer werden ignoriert: {attendees}")
                print(f"   Event wird ohne Teilnehmer erstellt.")
                # Kommentiert aus, da Service Accounts das nicht unterstützen:
                # event_data['attendees'] = [{'email': email} for email in attendees]
            
            # Event erstellen
            print(f"📅 Erstelle Event in Kalender: {self.calendar_id}")
            print(f"📅 Event-Daten: {event_data.get('summary', 'Kein Titel')} - {event_data.get('start', {}).get('dateTime', 'Kein Datum')}")
            created_event = self.service.events().insert(
                calendarId=self.calendar_id,
                body=event_data
            ).execute()
            
            print(f"✓ Event erfolgreich erstellt: {created_event.get('id')} - {created_event.get('summary')}")
            print(f"📅 Event HTML Link: {created_event.get('htmlLink', 'N/A')}")
            print(f"⚠ WICHTIG: Falls der Event nicht in deinem Google Kalender erscheint:")
            print(f"   1. Prüfe, ob dein Hauptkalender mit dieser E-Mail geteilt ist:")
            try:
                import json
                with open(self.service_account_file, 'r') as f:
                    sa_data = json.load(f)
                sa_email = sa_data.get('client_email')
                print(f"      {sa_email}")
            except:
                pass
            print(f"   2. Gewähre Berechtigung: 'Termine ändern' oder 'Vollzugriff'")
            print(f"   3. Siehe GOOGLE_CALENDAR_FREIGABE.md für Details")
            return self._format_event(created_event)
        except HttpError as e:
            error_details = e.error_details if hasattr(e, 'error_details') else str(e)
            error_message = f"Google Calendar API Fehler: {e.status_code} - {error_details}"
            print(f"ERROR: {error_message}")
            print(f"  Calendar ID: {self.calendar_id}")
            print(f"  Event Data: {event_data}")
            # Re-raise mit detaillierter Fehlermeldung
            raise Exception(error_message) from e
        except Exception as e:
            error_message = f"Unerwarteter Fehler beim Erstellen des Events: {str(e)}"
            print(f"ERROR: {error_message}")
            import traceback
            traceback.print_exc()
            raise Exception(error_message) from e
    
    def update_event(
        self,
        event_id: str,
        title: Optional[str] = None,
        description: Optional[str] = None,
        start: Optional[datetime] = None,
        end: Optional[datetime] = None,
        contract_id: Optional[str] = None,
        customer_name: Optional[str] = None
    ) -> Optional[Dict[str, Any]]:
        """
        Aktualisiert ein bestehendes Event.
        
        Args:
            event_id: Google Calendar Event ID
            title: Neuer Titel (optional)
            description: Neue Beschreibung (optional)
            start: Neue Startzeit (optional)
            end: Neue Endzeit (optional)
            contract_id: Optional: OrderID des Vertrags
            customer_name: Optional: Name des Kunden
        
        Returns:
            Aktualisiertes Event-Dictionary oder None bei Fehler
        """
        if not self.service:
            return None
        
        try:
            self._refresh_credentials()
            
            # Bestehendes Event abrufen
            event = self.service.events().get(
                calendarId=self.calendar_id,
                eventId=event_id
            ).execute()
            
            # Felder aktualisieren
            if title:
                event['summary'] = title
            if description is not None:
                event['description'] = description
            if start:
                event['start'] = {
                    'dateTime': start.isoformat(),
                    'timeZone': 'Europe/Berlin',
                }
            if end:
                event['end'] = {
                    'dateTime': end.isoformat(),
                    'timeZone': 'Europe/Berlin',
                }
            
            # Erweiterte Eigenschaften aktualisieren
            if contract_id or customer_name:
                if 'extendedProperties' not in event:
                    event['extendedProperties'] = {'private': {}}
                if 'private' not in event['extendedProperties']:
                    event['extendedProperties']['private'] = {}
                
                if contract_id:
                    event['extendedProperties']['private']['contract_id'] = contract_id
                if customer_name:
                    event['extendedProperties']['private']['customer_name'] = customer_name
            
            # Event aktualisieren
            updated_event = self.service.events().update(
                calendarId=self.calendar_id,
                eventId=event_id,
                body=event
            ).execute()
            
            return self._format_event(updated_event)
        except HttpError as e:
            print(f"ERROR: Google Calendar API error in update_event: {e}")
            return None
        except Exception as e:
            print(f"ERROR: Unexpected error in update_event: {e}")
            return None
    
    def delete_event(self, event_id: str) -> bool:
        """
        Löscht ein Event aus dem Kalender.
        
        Args:
            event_id: Google Calendar Event ID
        
        Returns:
            True bei Erfolg, False bei Fehler
        """
        if not self.service:
            return False
        
        try:
            self._refresh_credentials()
            
            self.service.events().delete(
                calendarId=self.calendar_id,
                eventId=event_id
            ).execute()
            
            return True
        except HttpError as e:
            print(f"ERROR: Google Calendar API error in delete_event: {e}")
            return False
        except Exception as e:
            print(f"ERROR: Unexpected error in delete_event: {e}")
            return False
    
    def _format_event(self, event: Dict[str, Any]) -> Dict[str, Any]:
        """
        Formatiert ein Google Calendar Event zu einem vereinfachten Format.
        
        Args:
            event: Google Calendar Event Dictionary
        
        Returns:
            Vereinfachtes Event-Dictionary
        """
        # Start- und Endzeit parsen
        start = event.get('start', {})
        end = event.get('end', {})
        
        start_time = start.get('dateTime') or start.get('date')
        end_time = end.get('dateTime') or end.get('date')
        
        # Erweiterte Eigenschaften extrahieren
        extended_props = event.get('extendedProperties', {}).get('private', {})
        
        return {
            'id': event.get('id'),
            'title': event.get('summary', ''),
            'description': event.get('description', ''),
            'start': start_time,
            'end': end_time,
            'html_link': event.get('htmlLink', ''),
            'contract_id': extended_props.get('contract_id'),
            'customer_name': extended_props.get('customer_name'),
            'attendees': [a.get('email') for a in event.get('attendees', [])],
        }

# Singleton-Instanz
_calendar_service = None

def get_calendar_service() -> GoogleCalendarService:
    """Gibt die Singleton-Instanz des Calendar Services zurück."""
    global _calendar_service
    if _calendar_service is None:
        _calendar_service = GoogleCalendarService()
    return _calendar_service

