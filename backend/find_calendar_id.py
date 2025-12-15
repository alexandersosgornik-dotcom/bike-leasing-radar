"""
Finde die Kalender-ID für "Verkauf Riegelsberg"
"""
import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from services.google_calendar import get_calendar_service

print("=" * 60)
print("KALENDER-ID FINDEN")
print("=" * 60)

service = get_calendar_service()

if not service or not service.service:
    print("✗ Google Calendar Service ist nicht initialisiert.")
    sys.exit(1)

print(f"✓ Service initialisiert")
print(f"  - Aktueller Calendar ID: {service.calendar_id}")
print()

try:
    # Versuche, die Kalender-Liste abzurufen
    # Mit Service Account kann das schwierig sein, daher versuchen wir auch direkt
    print("Suche nach Kalender 'Verkauf Riegelsberg'...")
    print()
    
    # Methode 1: Versuche calendarList abzurufen
    try:
        calendar_list = service.service.calendarList().list().execute()
        calendars = calendar_list.get('items', [])
        
        if calendars:
            print(f"✓ {len(calendars)} Kalender gefunden:")
            print()
            for cal in calendars:
                cal_id = cal.get('id', 'N/A')
                cal_summary = cal.get('summary', 'N/A')
                cal_access_role = cal.get('accessRole', 'N/A')
                
                if 'riegelsberg' in cal_summary.lower() or 'verkauf' in cal_summary.lower():
                    print(f"⭐ GEFUNDEN: {cal_summary}")
                    print(f"   Kalender-ID: {cal_id}")
                    print(f"   Zugriff: {cal_access_role}")
                    print()
                    print("=" * 60)
                    print("SETZE DIESE KALENDER-ID IN backend/.env:")
                    print("=" * 60)
                    print(f"GOOGLE_CALENDAR_ID={cal_id}")
                    print()
                    print("Dann Backend-Server neu starten!")
                    break
                else:
                    print(f"  {cal_summary} (ID: {cal_id})")
        else:
            print("⚠ Keine Kalender in der Liste gefunden.")
            print("   Das bedeutet, der Service Account hat keinen Zugriff auf geteilte Kalender.")
    except Exception as e:
        print(f"⚠ Konnte Kalender-Liste nicht abrufen: {e}")
        print()
    
    # Methode 2: Versuche direkt mit der E-Mail-Adresse
    print("=" * 60)
    print("ALTERNATIVE: VERWENDE KALENDER-ID AUS EINSTELLUNGEN")
    print("=" * 60)
    print()
    print("Die Kalender-ID für 'Verkauf Riegelsberg' ist wahrscheinlich:")
    print("  ladenlokal-riegelsberg@wecycle.de")
    print()
    print("So findest du die genaue Kalender-ID:")
    print("1. Öffne https://calendar.google.com")
    print("2. Gehe zu Einstellungen → Kalender")
    print("3. Klicke auf 'Verkauf Riegelsberg'")
    print("4. Scrolle nach unten zu 'Kalender-ID'")
    print("5. Kopiere die Kalender-ID (sieht aus wie eine E-Mail-Adresse)")
    print()
    print("Dann setze in backend/.env:")
    print("  GOOGLE_CALENDAR_ID=deine-kalender-id-hier")
    print()
    print("Und starte den Backend-Server neu!")
    
except Exception as e:
    print(f"✗ FEHLER: {e}")
    import traceback
    traceback.print_exc()

