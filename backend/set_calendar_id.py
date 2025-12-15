"""
Setze die GOOGLE_CALENDAR_ID in der .env Datei
"""
import os
import re

env_path = os.path.join(os.path.dirname(__file__), '.env')
calendar_id = "ladenlokal-riegelsberg@wecycle.de"

print("=" * 70)
print("KALENDER-ID IN .ENV SETZEN")
print("=" * 70)
print()

if not os.path.exists(env_path):
    print(f"✗ .env Datei nicht gefunden: {env_path}")
    print()
    print("Erstelle neue .env Datei...")
    with open(env_path, 'w', encoding='utf-8') as f:
        f.write(f"# Google Calendar Konfiguration\n")
        f.write(f"GOOGLE_CALENDAR_ID={calendar_id}\n")
    print(f"✓ Neue .env Datei erstellt mit GOOGLE_CALENDAR_ID={calendar_id}")
else:
    print(f"✓ .env Datei gefunden: {env_path}")
    print()
    
    # Lese .env Datei
    with open(env_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Prüfe ob GOOGLE_CALENDAR_ID bereits existiert
    pattern = r'^#?\s*GOOGLE_CALENDAR_ID=.*$'
    
    if re.search(pattern, content, re.MULTILINE):
        # Ersetze vorhandene Zeile
        new_content = re.sub(
            pattern,
            f'GOOGLE_CALENDAR_ID={calendar_id}',
            content,
            flags=re.MULTILINE
        )
        print(f"✓ GOOGLE_CALENDAR_ID aktualisiert")
    else:
        # Füge neue Zeile hinzu
        if not content.endswith('\n'):
            content += '\n'
        new_content = content + f"\n# Google Calendar Konfiguration\nGOOGLE_CALENDAR_ID={calendar_id}\n"
        print(f"✓ GOOGLE_CALENDAR_ID hinzugefügt")
    
    # Schreibe zurück
    with open(env_path, 'w', encoding='utf-8') as f:
        f.write(new_content)
    
    print(f"  → GOOGLE_CALENDAR_ID={calendar_id}")
    print()

print("=" * 70)
print("NÄCHSTE SCHRITTE:")
print("=" * 70)
print()
print("1. Backend-Server NEU STARTEN (wichtig!)")
print("2. Teste, ob Events jetzt im richtigen Kalender erstellt werden")
print()
print("Prüfe die Backend-Logs beim Start:")
print("  → Es sollte stehen: '✓ .env Datei geladen'")
print("  → Calendar ID sollte sein: ladenlokal-riegelsberg@wecycle.de")
print()

