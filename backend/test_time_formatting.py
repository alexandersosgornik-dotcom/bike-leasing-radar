"""
Test der Zeitformatierung für Google Calendar API
"""
import sys
import os
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from services.google_calendar import get_calendar_service

print("=" * 60)
print("ZEITFORMATIERUNG TEST")
print("=" * 60)

service = get_calendar_service()

if not service or not service.service:
    print("✗ Google Calendar Service ist nicht initialisiert.")
    sys.exit(1)

print("✓ Service initialisiert")
print()

# Test 1: Events mit verschiedenen Zeitformaten abrufen
print("1. TEST: Events mit korrekter Zeitformatierung abrufen")
print("-" * 60)

# Aktueller Monat
now = datetime.now()
start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
end_of_month = (start_of_month + timedelta(days=32)).replace(day=1) - timedelta(days=1)
end_of_month = end_of_month.replace(hour=23, minute=59, second=59)

# Konvertiere zu UTC für den Test
if start_of_month.tzinfo is None:
    start_of_month = start_of_month.replace(tzinfo=timezone.utc)
else:
    start_of_month = start_of_month.astimezone(timezone.utc)

if end_of_month.tzinfo is None:
    end_of_month = end_of_month.replace(tzinfo=timezone.utc)
else:
    end_of_month = end_of_month.astimezone(timezone.utc)

try:
    events = service.get_events(time_min=start_of_month, time_max=end_of_month, max_results=250)
    print(f"✓ Events erfolgreich abgerufen: {len(events)} Events gefunden")
    if events:
        print("\n  Gefundene Events:")
        for i, event in enumerate(events[:5], 1):
            print(f"  {i}. {event.get('title', 'Kein Titel')}")
            print(f"     Start: {event.get('start', 'N/A')}")
            print(f"     ID: {event.get('id', 'N/A')}")
    else:
        print("  - Keine Events im aktuellen Monat gefunden.")
except Exception as e:
    print(f"✗ Fehler: {e}")
    import traceback
    traceback.print_exc()

print()
print("=" * 60)
print("TEST ABGESCHLOSSEN")
print("=" * 60)

