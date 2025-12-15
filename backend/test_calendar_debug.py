"""
Umfassender Test: Warum erscheinen Events nicht im Google Kalender?
"""
import sys
import os
from datetime import datetime, timedelta
import json

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

# Setze die Kalender-ID
CALENDAR_ID = "ladenlokal-riegelsberg@wecycle.de"
os.environ['GOOGLE_CALENDAR_ID'] = CALENDAR_ID

from services.google_calendar import GoogleCalendarService

print("=" * 70)
print("UMFASSENDER GOOGLE KALENDER DEBUG-TEST")
print("=" * 70)
print()

service = GoogleCalendarService()

if not service or not service.service:
    print("✗ Google Calendar Service ist nicht initialisiert.")
    sys.exit(1)

print(f"✓ Service initialisiert")
print(f"  - Calendar ID: {service.calendar_id}")
print()

# 1. Prüfe Service Account E-Mail
print("=" * 70)
print("1. SERVICE ACCOUNT INFORMATIONEN")
print("=" * 70)
try:
    with open(service.service_account_file, 'r') as f:
        sa_data = json.load(f)
    service_account_email = sa_data.get('client_email')
    print(f"✓ Service Account E-Mail: {service_account_email}")
    print()
except Exception as e:
    print(f"✗ Fehler beim Lesen der Service Account Datei: {e}")
    service_account_email = None
    print()

# 2. Prüfe Kalender-Zugriff
print("=" * 70)
print("2. KALENDER-ZUGRIFF PRÜFEN")
print("=" * 70)
print(f"Versuche auf Kalender zuzugreifen: {CALENDAR_ID}")
print()

try:
    # Versuche, den Kalender direkt abzurufen
    calendar = service.service.calendars().get(calendarId=CALENDAR_ID).execute()
    print(f"✓ Kalender gefunden!")
    print(f"  - Name: {calendar.get('summary', 'N/A')}")
    print(f"  - Beschreibung: {calendar.get('description', 'N/A')}")
    print(f"  - Zeitzone: {calendar.get('timeZone', 'N/A')}")
    print(f"  - Zugriff: {calendar.get('accessRole', 'N/A')}")
    print()
except Exception as e:
    print(f"✗ FEHLER beim Zugriff auf Kalender: {e}")
    print()
    print("⚠ MÖGLICHE URSACHEN:")
    print("   1. Der Service Account hat keinen Zugriff auf diesen Kalender")
    print("   2. Die Kalender-ID ist falsch")
    print("   3. Der Kalender existiert nicht")
    print()
    print("💡 LÖSUNG:")
    if service_account_email:
        print(f"   1. Öffne https://calendar.google.com")
        print(f"   2. Gehe zu Einstellungen → Kalender")
        print(f"   3. Klicke auf 'Verkauf Riegelsberg'")
        print(f"   4. Stelle sicher, dass diese E-Mail hinzugefügt ist:")
        print(f"      {service_account_email}")
        print(f"   5. Berechtigung: 'Termine ändern' oder 'Vollzugriff'")
    print()

# 3. Erstelle Test-Event
print("=" * 70)
print("3. TEST-EVENT ERSTELLEN")
print("=" * 70)
tomorrow = datetime.now() + timedelta(days=1)
event_start = tomorrow.replace(hour=16, minute=0, second=0, microsecond=0)
event_end = event_start + timedelta(hours=1)

print(f"Event-Details:")
print(f"  - Titel: DEBUG TEST - Sichtbar in Google Kalender")
print(f"  - Start: {event_start.strftime('%Y-%m-%d %H:%M:%S')} (lokale Zeit)")
print(f"  - Ende: {event_end.strftime('%Y-%m-%d %H:%M:%S')} (lokale Zeit)")
print(f"  - Kalender: {CALENDAR_ID}")
print()

test_event_id = None
try:
    created_event = service.create_event(
        title="DEBUG TEST - Sichtbar in Google Kalender",
        description=f"Dieser Event wurde am {datetime.now().strftime('%Y-%m-%d %H:%M:%S')} erstellt. Falls du diesen Event siehst, funktioniert alles!",
        start=event_start,
        end=event_end,
        contract_id="DEBUG-TEST-001",
        customer_name="Debug Test"
    )
    
    if created_event:
        test_event_id = created_event['id']
        print(f"✓ Event erfolgreich erstellt!")
        print(f"  - Event ID: {test_event_id}")
        print(f"  - Titel: {created_event['title']}")
        print(f"  - Start (UTC): {created_event['start']}")
        print(f"  - HTML Link: {created_event.get('html_link', 'N/A')}")
        print()
    else:
        print("✗ FEHLER: Event konnte nicht erstellt werden.")
except Exception as e:
    print(f"✗ FEHLER beim Erstellen des Events: {e}")
    import traceback
    traceback.print_exc()
    print()

# 4. Versuche Event abzurufen
print("=" * 70)
print("4. TEST: EVENT ABRUFEN")
print("=" * 70)
if test_event_id:
    import time
    print("⏳ Warte 5 Sekunden, damit Google die Änderungen verarbeitet...")
    time.sleep(5)
    print()
    
    try:
        # Versuche Event direkt abzurufen
        print(f"Versuche Event direkt abzurufen (ID: {test_event_id})...")
        direct_event = service.service.events().get(
            calendarId=CALENDAR_ID,
            eventId=test_event_id
        ).execute()
        
        print(f"✓ Event direkt abgerufen!")
        print(f"  - ID: {direct_event.get('id')}")
        print(f"  - Titel: {direct_event.get('summary')}")
        print(f"  - Start: {direct_event.get('start', {})}")
        print(f"  - Status: {direct_event.get('status', 'N/A')}")
        print()
        
        # Prüfe, ob Event in der Liste erscheint
        print("Versuche Event in der Liste zu finden...")
        query_start = tomorrow.replace(hour=0, minute=0, second=0, microsecond=0)
        query_end = tomorrow.replace(hour=23, minute=59, second=59, microsecond=999)
        
        events = service.get_events(time_min=query_start, time_max=query_end, max_results=10)
        
        print(f"✓ Events abgerufen: {len(events)} Events gefunden")
        
        found = False
        for event in events:
            if event['id'] == test_event_id:
                print(f"✓ Test-Event in der Liste gefunden!")
                print(f"  - ID: {event['id']}")
                print(f"  - Titel: {event['title']}")
                print(f"  - Start: {event['start']}")
                found = True
                break
        
        if not found:
            print(f"⚠ Test-Event NICHT in der Liste gefunden!")
            print(f"   Das bedeutet:")
            print(f"   - Der Event wurde erstellt, aber nicht im Kalender angezeigt")
            print(f"   - Möglicherweise fehlt die Berechtigung zum Anzeigen")
        
    except Exception as e:
        print(f"✗ FEHLER beim Abrufen des Events: {e}")
        import traceback
        traceback.print_exc()
        print()
else:
    print("⚠ Kein Event-ID verfügbar, überspringe Abruf-Test")

# 5. Zusammenfassung und Lösungsvorschläge
print()
print("=" * 70)
print("5. ZUSAMMENFASSUNG UND LÖSUNGSVORSCHLÄGE")
print("=" * 70)
print()

if test_event_id:
    print("✓ Event wurde erfolgreich erstellt (ID: {})".format(test_event_id))
    print()
    print("Falls der Event NICHT im Google Kalender sichtbar ist:")
    print()
    print("1. PRÜFE KALENDER-FREIGABE:")
    if service_account_email:
        print(f"   - Öffne https://calendar.google.com")
        print(f"   - Gehe zu Einstellungen → Kalender")
        print(f"   - Klicke auf 'Verkauf Riegelsberg'")
        print(f"   - Prüfe, ob diese E-Mail in 'Geteilt mit' steht:")
        print(f"     {service_account_email}")
        print(f"   - Berechtigung sollte sein: 'Termine ändern' oder 'Vollzugriff'")
    print()
    print("2. PRÜFE KALENDER-ANSICHT:")
    print("   - Öffne https://calendar.google.com")
    print("   - Stelle sicher, dass 'Verkauf Riegelsberg' aktiviert ist (Häkchen)")
    print("   - Prüfe das Datum: {}".format(tomorrow.strftime('%d.%m.%Y')))
    print()
    print("3. PRÜFE EVENT-LINK:")
    if test_event_id:
        try:
            created_event = service.service.events().get(
                calendarId=CALENDAR_ID,
                eventId=test_event_id
            ).execute()
            html_link = created_event.get('htmlLink', 'N/A')
            if html_link != 'N/A':
                print(f"   Öffne diesen Link direkt:")
                print(f"   {html_link}")
        except:
            pass
    print()
    print("4. WARTE EINEN MOMENT:")
    print("   - Google braucht manchmal 1-2 Minuten, um Events zu synchronisieren")
    print("   - Aktualisiere den Kalender (F5)")
    print()
    print("5. PRÜFE BACKEND-LOGS:")
    print("   - Schaue in die Backend-Konsole")
    print("   - Prüfe, ob Fehler-Meldungen erscheinen")
else:
    print("✗ Event konnte nicht erstellt werden.")
    print("   Prüfe die Fehler-Meldungen oben.")

print()
print("=" * 70)
print("TEST ABGESCHLOSSEN")
print("=" * 70)

