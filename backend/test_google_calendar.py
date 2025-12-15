"""
Diagnose-Script für Google Calendar Integration
Prüft alle Konfigurationen und testet die Verbindung
"""
import os
import sys
from pathlib import Path

print("=" * 60)
print("GOOGLE CALENDAR DIAGNOSE")
print("=" * 60)

# 1. Prüfe Service Account Key
print("\n1. SERVICE ACCOUNT KEY")
print("-" * 60)
service_account_file = Path("service-account-key.json")
if service_account_file.exists():
    print(f"✓ Datei gefunden: {service_account_file.absolute()}")
    try:
        import json
        with open(service_account_file, 'r') as f:
            key_data = json.load(f)
            print(f"✓ JSON ist gültig")
            print(f"  - Client Email: {key_data.get('client_email', 'NICHT GEFUNDEN')}")
            print(f"  - Project ID: {key_data.get('project_id', 'NICHT GEFUNDEN')}")
        # Prüfe ob Datei im richtigen Verzeichnis ist
        if service_account_file.parent.name != "backend":
            print(f"⚠ WARNUNG: Datei ist nicht im 'backend' Verzeichnis!")
    except Exception as e:
        print(f"✗ Fehler beim Lesen der Datei: {e}")
else:
    print(f"✗ Datei NICHT gefunden: {service_account_file.absolute()}")

# 2. Prüfe Umgebungsvariablen
print("\n2. UMGEBUNGSVARIABLEN")
print("-" * 60)
env_vars = {
    "GOOGLE_SERVICE_ACCOUNT_FILE": os.getenv("GOOGLE_SERVICE_ACCOUNT_FILE"),
    "GOOGLE_CALENDAR_ID": os.getenv("GOOGLE_CALENDAR_ID"),
    "GOOGLE_CLIENT_ID": os.getenv("GOOGLE_CLIENT_ID"),
    "GOOGLE_CLIENT_SECRET": os.getenv("GOOGLE_CLIENT_SECRET"),
    "GOOGLE_REFRESH_TOKEN": os.getenv("GOOGLE_REFRESH_TOKEN"),
}

for key, value in env_vars.items():
    if value:
        if "SECRET" in key or "TOKEN" in key:
            print(f"✓ {key}: *** (gesetzt)")
        else:
            print(f"✓ {key}: {value}")
    else:
        print(f"○ {key}: NICHT GESETZT")

# 3. Prüfe Service Initialisierung
print("\n3. SERVICE INITIALISIERUNG")
print("-" * 60)
try:
    sys.path.insert(0, str(Path(__file__).parent))
    from services.google_calendar import get_calendar_service
    
    service = get_calendar_service()
    
    if service.service:
        print("✓ Service erfolgreich initialisiert")
        print(f"  - Calendar ID: {service.calendar_id}")
        print(f"  - Service Account File: {service.service_account_file}")
        
        # 4. Test: Events abrufen
        print("\n4. TEST: EVENTS ABRUFEN")
        print("-" * 60)
        try:
            events = service.get_events(max_results=5)
            print(f"✓ Events erfolgreich abgerufen: {len(events)} Events gefunden")
            if events:
                print("\n  Erste Events:")
                for i, event in enumerate(events[:3], 1):
                    print(f"  {i}. {event.get('title', 'Kein Titel')} - {event.get('start', 'Kein Datum')}")
        except Exception as e:
            print(f"✗ Fehler beim Abrufen von Events: {e}")
            print(f"  Fehlertyp: {type(e).__name__}")
            import traceback
            traceback.print_exc()
        
        # 5. Test: Event erstellen
        print("\n5. TEST: EVENT ERSTELLEN")
        print("-" * 60)
        try:
            from datetime import datetime, timedelta
            test_start = datetime.now() + timedelta(days=1)
            test_end = test_start + timedelta(hours=1)
            
            test_event = service.create_event(
                title="TEST - Google Calendar Diagnose",
                description="Dies ist ein Test-Event zur Diagnose",
                start=test_start,
                end=test_end,
                contract_id="TEST-001",
                customer_name="Test Kunde"
            )
            
            if test_event:
                print(f"✓ Test-Event erfolgreich erstellt")
                print(f"  - Event ID: {test_event.get('id')}")
                print(f"  - Titel: {test_event.get('title')}")
                print(f"  - Start: {test_event.get('start')}")
                print(f"  - HTML Link: {test_event.get('html_link', 'N/A')}")
                
                # Event wieder löschen
                try:
                    service.delete_event(test_event['id'])
                    print(f"✓ Test-Event wieder gelöscht")
                except Exception as e:
                    print(f"⚠ Test-Event konnte nicht gelöscht werden: {e}")
            else:
                print("✗ Event wurde nicht erstellt (Rückgabewert: None)")
        except Exception as e:
            print(f"✗ Fehler beim Erstellen von Events: {e}")
            print(f"  Fehlertyp: {type(e).__name__}")
            import traceback
            traceback.print_exc()
    else:
        print("✗ Service konnte NICHT initialisiert werden")
        print("  Mögliche Ursachen:")
        print("  - Service Account Key fehlt oder ist ungültig")
        print("  - OAuth Credentials fehlen")
        print("  - Keine Berechtigung für Google Calendar API")
        
except Exception as e:
    print(f"✗ Fehler beim Laden des Services: {e}")
    import traceback
    traceback.print_exc()

# 6. Prüfe Kalender-Berechtigungen
print("\n6. KALENDER-BERECHTIGUNGEN")
print("-" * 60)
if service_account_file.exists():
    try:
        import json
        with open(service_account_file, 'r') as f:
            key_data = json.load(f)
            service_email = key_data.get('client_email')
            if service_email:
                print(f"Service Account E-Mail: {service_email}")
                print("\n⚠ WICHTIG: Prüfe folgendes in Google Calendar:")
                print(f"  1. Öffne https://calendar.google.com")
                print(f"  2. Gehe zu Einstellungen → Kalender teilen")
                print(f"  3. Füge diese E-Mail hinzu: {service_email}")
                print(f"  4. Gewähre Berechtigung: 'Termine ändern' oder 'Vollzugriff'")
                print(f"  5. Falls du einen spezifischen Kalender verwendest:")
                print(f"     - Gehe zu Einstellungen → Kalender")
                print(f"     - Klicke auf den gewünschten Kalender")
                print(f"     - Kopiere die 'Kalender-ID'")
                print(f"     - Setze GOOGLE_CALENDAR_ID in backend/.env")
    except Exception as e:
        print(f"✗ Fehler: {e}")

print("\n" + "=" * 60)
print("DIAGNOSE ABGESCHLOSSEN")
print("=" * 60)

