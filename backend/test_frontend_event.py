"""
Test: Simuliere Event-Erstellung wie vom Frontend
"""
import sys
import os
from datetime import datetime

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

# Lade .env
from dotenv import load_dotenv
env_path = os.path.join(os.path.dirname(__file__), '.env')
if os.path.exists(env_path):
    load_dotenv(env_path)

from services.google_calendar import get_calendar_service

print("=" * 70)
print("TEST: EVENT-ERSTELLUNG WIE VOM FRONTEND")
print("=" * 70)
print()

service = get_calendar_service()

if not service or not service.service:
    print("✗ Google Calendar Service ist nicht initialisiert.")
    sys.exit(1)

print(f"✓ Service initialisiert")
print(f"  - Calendar ID: {service.calendar_id}")
print()

# Simuliere Frontend-Daten (lokale Zeit ohne Zeitzone)
# Frontend sendet: "2025-12-18T10:00:00" (als String, wird zu naive datetime geparst)
test_date_str = "2025-12-18T10:00:00"
test_end_str = "2025-12-18T11:00:00"

print(f"Simuliere Frontend-Daten:")
print(f"  - Start: {test_date_str} (lokale Zeit, keine Zeitzone)")
print(f"  - Ende: {test_end_str} (lokale Zeit, keine Zeitzone)")
print()

# Parse als naive datetime (wie FastAPI es macht)
start_dt = datetime.fromisoformat(test_date_str)
end_dt = datetime.fromisoformat(test_end_str)

print(f"Geparste Datetime-Objekte:")
print(f"  - Start: {start_dt} (naive: {start_dt.tzinfo is None})")
print(f"  - Ende: {end_dt} (naive: {end_dt.tzinfo is None})")
print()

try:
    created_event = service.create_event(
        title="test termin",
        description="",
        start=start_dt,
        end=end_dt,
        contract_id=None,
        customer_name=None,
        attendees=["alex@wecycle.de"]
    )
    
    if created_event:
        print(f"✓ Event erfolgreich erstellt!")
        print(f"  - Event ID: {created_event['id']}")
        print(f"  - Titel: {created_event['title']}")
        print(f"  - Start: {created_event['start']}")
        print(f"  - HTML Link: {created_event.get('html_link', 'N/A')}")
    else:
        print("✗ FEHLER: Event konnte nicht erstellt werden (None zurückgegeben)")
except Exception as e:
    print(f"✗ FEHLER: {e}")
    import traceback
    traceback.print_exc()

