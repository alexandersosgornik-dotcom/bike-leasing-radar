"""
Prüfe, welche Kalender-ID der Backend-Service aktuell verwendet
"""
import sys
import os

# Simuliere Backend-Umgebung
backend_dir = os.path.abspath(os.path.dirname(__file__))
sys.path.insert(0, backend_dir)

# Lade .env Datei falls vorhanden
from dotenv import load_dotenv
env_path = os.path.join(backend_dir, '.env')
if os.path.exists(env_path):
    load_dotenv(env_path)
    print("✓ .env Datei geladen")
else:
    print("⚠ .env Datei nicht gefunden")

print("=" * 70)
print("BACKEND KALENDER-ID PRÜFUNG")
print("=" * 70)
print()

# Prüfe Umgebungsvariablen
calendar_id_from_env = os.getenv("GOOGLE_CALENDAR_ID")
print(f"GOOGLE_CALENDAR_ID aus Umgebungsvariablen: {calendar_id_from_env or 'NICHT GESETZT'}")
print()

# Initialisiere Service (wie im Backend)
from services.google_calendar import GoogleCalendarService

service = GoogleCalendarService()

print(f"Service Calendar ID: {service.calendar_id}")
print()

if service.calendar_id == "primary":
    print("⚠ PROBLEM GEFUNDEN!")
    print()
    print("Der Service verwendet 'primary' statt der spezifischen Kalender-ID!")
    print()
    print("LÖSUNG:")
    print("1. Öffne backend/.env")
    print("2. Finde die Zeile:")
    print("   # GOOGLE_CALENDAR_ID=...")
    print("3. Entferne das # und setze:")
    print("   GOOGLE_CALENDAR_ID=ladenlokal-riegelsberg@wecycle.de")
    print("4. Speichere die Datei")
    print("5. Starte den Backend-Server NEU")
    print()
elif service.calendar_id == "ladenlokal-riegelsberg@wecycle.de":
    print("✓ Kalender-ID ist korrekt gesetzt!")
    print()
    print("Falls Events trotzdem nicht erscheinen:")
    print("1. Prüfe, ob der Backend-Server die .env Datei lädt")
    print("2. Prüfe, ob der Backend-Server nach Änderungen neu gestartet wurde")
    print("3. Prüfe die Backend-Logs beim Erstellen eines Events")
else:
    print(f"ℹ Kalender-ID: {service.calendar_id}")
    print("   (Nicht 'primary', aber auch nicht 'ladenlokal-riegelsberg@wecycle.de')")

