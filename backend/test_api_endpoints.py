"""
Test der REST-API-Endpunkte für Google Calendar
"""
import requests
import json
from datetime import datetime, timedelta

BASE_URL = "http://172.29.32.1:8000"
TOKEN = "test"  # Test-Token

print("=" * 60)
print("REST-API ENDPUNKT TEST")
print("=" * 60)

headers = {
    "Authorization": f"Bearer {TOKEN}",
    "Content-Type": "application/json"
}

# 1. Test: Events abrufen (aktueller Monat)
print("\n1. TEST: EVENTS ABRUFEN (Aktueller Monat)")
print("-" * 60)
now = datetime.now()
start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
end_of_month = (start_of_month + timedelta(days=32)).replace(day=1) - timedelta(days=1)
end_of_month = end_of_month.replace(hour=23, minute=59, second=59)

params = {
    "time_min": start_of_month.isoformat() + "Z",
    "time_max": end_of_month.isoformat() + "Z",
    "max_results": 250
}

try:
    response = requests.get(f"{BASE_URL}/calendar/events", headers=headers, params=params)
    print(f"Status Code: {response.status_code}")
    
    if response.status_code == 200:
        events = response.json()
        print(f"✓ Events erfolgreich abgerufen: {len(events)} Events gefunden")
        if events:
            print("\n  Gefundene Events:")
            for i, event in enumerate(events[:5], 1):
                print(f"  {i}. {event.get('title', 'Kein Titel')}")
                print(f"     Start: {event.get('start', 'N/A')}")
                print(f"     ID: {event.get('id', 'N/A')}")
    else:
        print(f"✗ Fehler: {response.status_code}")
        print(f"  Antwort: {response.text}")
except Exception as e:
    print(f"✗ Fehler: {e}")

# 2. Test: Event erstellen
print("\n2. TEST: EVENT ERSTELLEN")
print("-" * 60)
tomorrow = datetime.now() + timedelta(days=1)
event_start = tomorrow.replace(hour=14, minute=0, second=0, microsecond=0)
event_end = event_start + timedelta(hours=1)

event_data = {
    "title": "API-TEST - Event für Frontend",
    "description": "Dieser Event wurde über die REST-API erstellt und sollte im Frontend sichtbar sein",
    "start": event_start.isoformat() + "Z",
    "end": event_end.isoformat() + "Z",
    "contract_id": "API-TEST-001",
    "customer_name": "API Test Kunde"
}

try:
    response = requests.post(f"{BASE_URL}/calendar/events", headers=headers, json=event_data)
    print(f"Status Code: {response.status_code}")
    
    if response.status_code == 201:
        event = response.json()
        print(f"✓ Event erfolgreich erstellt")
        print(f"  - ID: {event.get('id')}")
        print(f"  - Titel: {event.get('title')}")
        print(f"  - Start: {event.get('start')}")
        print(f"  - HTML Link: {event.get('html_link', 'N/A')}")
        print(f"\n  📅 Prüfe in Google Calendar:")
        print(f"     Datum: {event_start.strftime('%d.%m.%Y')} um {event_start.strftime('%H:%M')} Uhr")
        print(f"     Titel: {event.get('title')}")
    else:
        print(f"✗ Fehler: {response.status_code}")
        print(f"  Antwort: {response.text}")
except Exception as e:
    print(f"✗ Fehler: {e}")

# 3. Test: Upcoming Events
print("\n3. TEST: UPCOMING EVENTS (Nächste 7 Tage)")
print("-" * 60)
try:
    response = requests.get(f"{BASE_URL}/calendar/events/upcoming?days=7", headers=headers)
    print(f"Status Code: {response.status_code}")
    
    if response.status_code == 200:
        events = response.json()
        print(f"✓ Upcoming Events: {len(events)} Events in den nächsten 7 Tagen")
        if events:
            print("\n  Anstehende Events:")
            for i, event in enumerate(events[:5], 1):
                print(f"  {i}. {event.get('title', 'Kein Titel')}")
                print(f"     Start: {event.get('start', 'N/A')}")
    else:
        print(f"✗ Fehler: {response.status_code}")
        print(f"  Antwort: {response.text}")
except Exception as e:
    print(f"✗ Fehler: {e}")

# 4. Test: OAuth Status
print("\n4. TEST: OAUTH STATUS")
print("-" * 60)
try:
    response = requests.get(f"{BASE_URL}/calendar/oauth/status", headers=headers)
    print(f"Status Code: {response.status_code}")
    
    if response.status_code == 200:
        status = response.json()
        print(f"✓ OAuth Status abgerufen:")
        print(f"  - Service initialisiert: {status.get('service_initialized', False)}")
        print(f"  - Status: {status.get('status', 'unknown')}")
        print(f"  - Client ID gesetzt: {status.get('client_id_configured', False)}")
        print(f"  - Refresh Token gesetzt: {status.get('refresh_token_configured', False)}")
        print(f"  - Credentials Datei existiert: {status.get('credentials_file_exists', False)}")
    else:
        print(f"✗ Fehler: {response.status_code}")
        print(f"  Antwort: {response.text}")
except Exception as e:
    print(f"✗ Fehler: {e}")

print("\n" + "=" * 60)
print("API-TEST ABGESCHLOSSEN")
print("=" * 60)
print("\n📋 NÄCHSTE SCHRITTE:")
print("1. Prüfe, ob der erstellte Event in Google Calendar sichtbar ist")
print("2. Öffne das Frontend und gehe zur Kalender-Ansicht")
print("3. Prüfe die Browser-Konsole (F12) für Event-Logs")
print("4. Prüfe, ob Events im Frontend-Kalender angezeigt werden")

