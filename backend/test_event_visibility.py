"""
Test: Event erstellen und sofort abrufen, um Sichtbarkeit zu prüfen
"""
import sys
from pathlib import Path
from datetime import datetime, timedelta

sys.path.insert(0, str(Path(__file__).parent))
from services.google_calendar import get_calendar_service

print("=" * 60)
print("EVENT SICHTBARKEIT TEST")
print("=" * 60)

service = get_calendar_service()

if not service.service:
    print("✗ Service nicht initialisiert!")
    sys.exit(1)

print(f"✓ Service initialisiert")
print(f"  Calendar ID: {service.calendar_id}")

# Erstelle Test-Event für morgen
tomorrow = datetime.now() + timedelta(days=1)
start = tomorrow.replace(hour=10, minute=0, second=0, microsecond=0)
end = start + timedelta(hours=1)

print(f"\n1. ERSTELLE TEST-EVENT")
print("-" * 60)
print(f"  Start: {start}")
print(f"  Ende: {end}")

try:
    event = service.create_event(
        title="TEST - Sichtbar im Frontend",
        description="Dieser Event sollte im Frontend sichtbar sein",
        start=start,
        end=end,
        contract_id="TEST-001",
        customer_name="Test Kunde"
    )
    
    if event:
        event_id = event.get('id')
        print(f"✓ Event erstellt: {event_id}")
        print(f"  Titel: {event.get('title')}")
        print(f"  HTML Link: {event.get('html_link', 'N/A')}")
        
        # Warte kurz
        import time
        print("\n⏳ Warte 2 Sekunden...")
        time.sleep(2)
        
        # Versuche Event sofort abzurufen
        print(f"\n2. RUFE EVENT AB")
        print("-" * 60)
        
        # Abruf mit Zeitbereich
        time_min = start - timedelta(days=1)
        time_max = end + timedelta(days=1)
        
        events = service.get_events(time_min=time_min, time_max=time_max, max_results=10)
        print(f"✓ Events abgerufen: {len(events)} Events gefunden")
        
        found = False
        for e in events:
            if e.get('id') == event_id:
                found = True
                print(f"✓ Event gefunden in Abfrage!")
                print(f"  - ID: {e.get('id')}")
                print(f"  - Titel: {e.get('title')}")
                print(f"  - Start: {e.get('start')}")
                break
        
        if not found:
            print(f"✗ Event NICHT in Abfrage gefunden!")
            print(f"  Event wurde erstellt, aber nicht abgerufen.")
            print(f"  Mögliche Ursachen:")
            print(f"  1. Service Account hat keinen Zugriff auf Kalender '{service.calendar_id}'")
            print(f"  2. Event wurde in einem anderen Kalender erstellt")
            print(f"  3. Zeitbereich stimmt nicht überein")
            
            # Versuche Event direkt abzurufen
            print(f"\n3. DIREKTER EVENT-ABRUF")
            print("-" * 60)
            try:
                direct_event = service.service.events().get(
                    calendarId=service.calendar_id,
                    eventId=event_id
                ).execute()
                print(f"✓ Event direkt abrufbar!")
                print(f"  Titel: {direct_event.get('summary')}")
                print(f"  Start: {direct_event.get('start')}")
                print(f"\n⚠ PROBLEM: Event ist direkt abrufbar, aber nicht in Liste!")
                print(f"  → Service Account hat möglicherweise nur Lese-/Schreibrechte,")
                print(f"    aber nicht die Berechtigung, alle Events zu sehen.")
            except Exception as e:
                print(f"✗ Event NICHT direkt abrufbar: {e}")
                print(f"\n⚠ PROBLEM: Service Account hat keinen Zugriff auf diesen Kalender!")
                print(f"  → Füge Service Account E-Mail zum Kalender hinzu:")
                print(f"    bike-leasing-calendar@animated-falcon-479516-n2.iam.gserviceaccount.com")
    else:
        print("✗ Event konnte nicht erstellt werden")
        
except Exception as e:
    print(f"✗ Fehler: {e}")
    import traceback
    traceback.print_exc()

print("\n" + "=" * 60)

