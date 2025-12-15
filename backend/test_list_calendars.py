"""
Test: Liste alle verfügbaren Kalender
"""
import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from services.google_calendar import get_calendar_service

print("=" * 60)
print("VERFÜGBARE KALENDER")
print("=" * 60)

service = get_calendar_service()

if not service or not service.service:
    print("✗ Google Calendar Service ist nicht initialisiert.")
    sys.exit(1)

print(f"✓ Service initialisiert")
print(f"  - Aktueller Calendar ID: {service.calendar_id}")
print()

try:
    # Liste alle Kalender auf
    calendar_list = service.service.calendarList().list().execute()
    calendars = calendar_list.get('items', [])
    
    print(f"✓ {len(calendars)} Kalender gefunden:")
    print()
    
    for cal in calendars:
        cal_id = cal.get('id', 'N/A')
        cal_summary = cal.get('summary', 'N/A')
        cal_access_role = cal.get('accessRole', 'N/A')
        cal_primary = cal.get('primary', False)
        
        marker = "⭐" if cal_primary else "  "
        print(f"{marker} {cal_summary}")
        print(f"     ID: {cal_id}")
        print(f"     Zugriff: {cal_access_role}")
        print()
    
    print("=" * 60)
    print("HINWEISE:")
    print("=" * 60)
    print()
    print("1. Der 'primary' Kalender ist dein Hauptkalender")
    print("2. Service Account Kalender haben normalerweise eine E-Mail-ähnliche ID")
    print("3. Um Events im Hauptkalender zu sehen:")
    print("   - Der Service Account muss Zugriff auf deinen Hauptkalender haben")
    print("   - ODER: Teile deinen Hauptkalender mit der Service Account E-Mail")
    print()
    
    # Prüfe Service Account E-Mail
    try:
        import json
        with open(service.service_account_file, 'r') as f:
            sa_data = json.load(f)
        service_account_email = sa_data.get('client_email')
        print(f"Service Account E-Mail: {service_account_email}")
        print()
        print("So teilst du deinen Kalender:")
        print("1. Öffne https://calendar.google.com")
        print("2. Gehe zu Einstellungen → Kalender teilen")
        print("3. Füge diese E-Mail hinzu:")
        print(f"   {service_account_email}")
        print("4. Gewähre Berechtigung: 'Termine ändern' oder 'Vollzugriff'")
    except Exception as e:
        print(f"Fehler beim Lesen der Service Account E-Mail: {e}")
        
except Exception as e:
    print(f"✗ FEHLER beim Abrufen der Kalender-Liste: {e}")
    import traceback
    traceback.print_exc()

