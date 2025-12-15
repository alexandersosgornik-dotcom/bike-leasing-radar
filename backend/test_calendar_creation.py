"""
Test: Event-Erstellung und Sichtbarkeit im Google Kalender
"""
import sys
import os
from datetime import datetime, timedelta

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from services.google_calendar import get_calendar_service

print("=" * 60)
print("GOOGLE KALENDER EVENT-ERSTELLUNG TEST")
print("=" * 60)

service = get_calendar_service()

if not service or not service.service:
    print("✗ Google Calendar Service ist nicht initialisiert.")
    sys.exit(1)

print(f"✓ Service initialisiert")
print(f"  - Calendar ID: {service.calendar_id}")
print(f"  - Service Account File: {service.service_account_file}")
print()

# Prüfe Service Account E-Mail
try:
    import json
    with open(service.service_account_file, 'r') as f:
        sa_data = json.load(f)
    service_account_email = sa_data.get('client_email')
    print(f"  - Service Account E-Mail: {service_account_email}")
except Exception as e:
    print(f"  - Fehler beim Lesen der Service Account Datei: {e}")
    service_account_email = None

print()
print("=" * 60)
print("1. ERSTELLE TEST-EVENT")
print("=" * 60)

# Erstelle Event für morgen um 14:00 Uhr
tomorrow = datetime.now() + timedelta(days=1)
event_start = tomorrow.replace(hour=14, minute=0, second=0, microsecond=0)
event_end = event_start + timedelta(hours=1)

print(f"Event-Details:")
print(f"  - Titel: TEST - Sichtbar in Google Kalender")
print(f"  - Start: {event_start.strftime('%Y-%m-%d %H:%M:%S')} (lokale Zeit)")
print(f"  - Ende: {event_end.strftime('%Y-%m-%d %H:%M:%S')} (lokale Zeit)")
print()

test_event_id = None
try:
    created_event = service.create_event(
        title="TEST - Sichtbar in Google Kalender",
        description="Dieser Event sollte direkt im Google Kalender sichtbar sein. Prüfe https://calendar.google.com",
        start=event_start,
        end=event_end,
        contract_id="TEST-CALENDAR-001",
        customer_name="Test Kalender Sichtbarkeit"
    )
    
    if created_event:
        test_event_id = created_event['id']
        print(f"✓ Event erfolgreich erstellt!")
        print(f"  - Event ID: {test_event_id}")
        print(f"  - Titel: {created_event['title']}")
        print(f"  - Start: {created_event['start']}")
        print(f"  - HTML Link: {created_event.get('html_link', 'N/A')}")
        print()
        print(f"📅 Öffne diesen Link im Browser:")
        print(f"   {created_event.get('html_link', 'N/A')}")
        print()
    else:
        print("✗ FEHLER: Event konnte nicht erstellt werden.")
except Exception as e:
    print(f"✗ FEHLER beim Erstellen des Events: {e}")
    import traceback
    traceback.print_exc()

print()
print("=" * 60)
print("2. PRÜFE KALENDER-BERECHTIGUNGEN")
print("=" * 60)
print()
if service_account_email:
    print(f"⚠ WICHTIG: Stelle sicher, dass der Service Account Zugriff hat!")
    print()
    print(f"Service Account E-Mail: {service_account_email}")
    print()
    print("Schritte:")
    print("1. Öffne https://calendar.google.com")
    print("2. Gehe zu Einstellungen → Kalender teilen")
    if service.calendar_id == "primary":
        print("3. Teile deinen HAUPTKALENDER mit dieser E-Mail:")
    else:
        print(f"3. Teile den Kalender '{service.calendar_id}' mit dieser E-Mail:")
    print(f"   {service_account_email}")
    print("4. Gewähre Berechtigung: 'Termine ändern' oder 'Vollzugriff'")
    print()
    print("5. Falls du einen spezifischen Kalender verwenden möchtest:")
    print("   - Gehe zu Einstellungen → Kalender")
    print("   - Klicke auf den gewünschten Kalender")
    print("   - Kopiere die 'Kalender-ID' (sieht aus wie eine E-Mail-Adresse)")
    print("   - Setze GOOGLE_CALENDAR_ID in backend/.env")
else:
    print("⚠ Service Account E-Mail konnte nicht ermittelt werden.")

print()
print("=" * 60)
print("3. TEST: EVENT ABRUFEN")
print("=" * 60)
print()

if test_event_id:
    import time
    print("⏳ Warte 3 Sekunden, damit Google die Änderungen verarbeitet...")
    time.sleep(3)
    
    try:
        # Rufe Events für morgen ab
        query_start = tomorrow.replace(hour=0, minute=0, second=0, microsecond=0)
        query_end = tomorrow.replace(hour=23, minute=59, second=59, microsecond=999)
        
        events = service.get_events(time_min=query_start, time_max=query_end, max_results=10)
        
        print(f"✓ Events abgerufen: {len(events)} Events gefunden")
        
        found = False
        for event in events:
            if event['id'] == test_event_id:
                print(f"✓ Test-Event gefunden!")
                print(f"  - ID: {event['id']}")
                print(f"  - Titel: {event['title']}")
                print(f"  - Start: {event['start']}")
                found = True
                break
        
        if not found:
            print(f"⚠ Test-Event nicht in der Abfrage gefunden.")
            print(f"   Das könnte bedeuten:")
            print(f"   - Der Service Account hat keinen Zugriff auf den Kalender")
            print(f"   - Der Event wurde in einem anderen Kalender erstellt")
            print(f"   - Es gibt ein Berechtigungsproblem")
    except Exception as e:
        print(f"✗ FEHLER beim Abrufen der Events: {e}")
        import traceback
        traceback.print_exc()

print()
print("=" * 60)
print("TEST ABGESCHLOSSEN")
print("=" * 60)
print()
print("📋 NÄCHSTE SCHRITTE:")
print("1. Prüfe, ob der Event im Google Kalender sichtbar ist")
print("2. Falls nicht, prüfe die Kalender-Berechtigungen (siehe oben)")
print("3. Prüfe, ob der richtige Kalender verwendet wird (Calendar ID oben)")

