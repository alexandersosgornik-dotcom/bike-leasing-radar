"""
Test: Event in spezifischem Kalender erstellen
"""
import sys
import os
from datetime import datetime, timedelta

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

# Setze die Kalender-ID für diesen Test
TEST_CALENDAR_ID = "ladenlokal-riegelsberg@wecycle.de"  # Ersetze mit deiner tatsächlichen Kalender-ID

print("=" * 60)
print("TEST: EVENT IN SPEZIFISCHEM KALENDER ERSTELLEN")
print("=" * 60)
print()
print(f"Kalender-ID: {TEST_CALENDAR_ID}")
print()

# Temporär die Kalender-ID setzen
os.environ['GOOGLE_CALENDAR_ID'] = TEST_CALENDAR_ID

from services.google_calendar import GoogleCalendarService

service = GoogleCalendarService()

if not service or not service.service:
    print("✗ Google Calendar Service ist nicht initialisiert.")
    sys.exit(1)

print(f"✓ Service initialisiert")
print(f"  - Calendar ID: {service.calendar_id}")
print()

if service.calendar_id != TEST_CALENDAR_ID:
    print(f"⚠ WARNUNG: Calendar ID stimmt nicht überein!")
    print(f"   Erwartet: {TEST_CALENDAR_ID}")
    print(f"   Tatsächlich: {service.calendar_id}")
    print()

# Erstelle Test-Event
tomorrow = datetime.now() + timedelta(days=1)
event_start = tomorrow.replace(hour=15, minute=0, second=0, microsecond=0)
event_end = event_start + timedelta(hours=1)

print("Erstelle Test-Event...")
print(f"  - Datum: {event_start.strftime('%Y-%m-%d %H:%M')}")
print()

try:
    created_event = service.create_event(
        title="TEST - Verkauf Riegelsberg Kalender",
        description="Dieser Event sollte im Kalender 'Verkauf Riegelsberg' erscheinen.",
        start=event_start,
        end=event_end,
        contract_id="TEST-RIEGELSBERG-001",
        customer_name="Test Riegelsberg"
    )
    
    if created_event:
        print(f"✓ Event erfolgreich erstellt!")
        print(f"  - Event ID: {created_event['id']}")
        print(f"  - Titel: {created_event['title']}")
        print(f"  - HTML Link: {created_event.get('html_link', 'N/A')}")
        print()
        print("📅 Prüfe jetzt im Google Kalender 'Verkauf Riegelsberg':")
        print(f"   {created_event.get('html_link', 'N/A')}")
        print()
        print("Falls der Event nicht erscheint:")
        print("1. Prüfe, ob die Kalender-ID korrekt ist")
        print("2. Prüfe, ob der Service Account Zugriff auf diesen Kalender hat")
        print("3. Warte 1-2 Minuten (Google braucht manchmal Zeit)")
    else:
        print("✗ FEHLER: Event konnte nicht erstellt werden.")
except Exception as e:
    print(f"✗ FEHLER: {e}")
    import traceback
    traceback.print_exc()
    print()
    print("Mögliche Ursachen:")
    print("1. Die Kalender-ID ist falsch")
    print("2. Der Service Account hat keinen Zugriff auf diesen Kalender")
    print("3. Der Kalender existiert nicht")

