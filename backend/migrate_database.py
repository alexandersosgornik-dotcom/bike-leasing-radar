"""
Datenbank-Migrations-Skript für Bike Leasing Radar
Dieses Skript erstellt die Datenbanktabellen neu mit allen erweiterten Feldern.

ACHTUNG: Dieses Skript löscht alle bestehenden Daten!
Für Produktionsumgebungen sollte Alembic für Migrationen verwendet werden.
"""

import sys
from database import engine, Base
from models import User, Dataset

def migrate_database():
    """
    Erstellt alle Tabellen neu basierend auf den aktuellen Models.
    WARNUNG: Löscht alle bestehenden Daten!
    """
    print("=" * 60)
    print("DATENBANK-MIGRATION - Bike Leasing Radar")
    print("=" * 60)
    print()
    print("WARNUNG: Dieser Vorgang löscht ALLE bestehenden Daten!")
    print()
    
    # Sicherheitsabfrage
    response = input("Möchten Sie fortfahren? (ja/nein): ")
    if response.lower() not in ['ja', 'j', 'yes', 'y']:
        print("Migration abgebrochen.")
        sys.exit(0)
    
    print()
    print("Lösche alte Tabellen...")
    Base.metadata.drop_all(bind=engine)
    print("✓ Alte Tabellen gelöscht")
    
    print()
    print("Erstelle neue Tabellen mit erweiterten Feldern...")
    Base.metadata.create_all(bind=engine)
    print("✓ Neue Tabellen erstellt")
    
    print()
    print("=" * 60)
    print("Migration erfolgreich abgeschlossen!")
    print("=" * 60)
    print()
    print("Nächste Schritte:")
    print("1. Führen Sie 'python init_users.py' aus, um den Admin-Benutzer anzulegen")
    print("2. Starten Sie das Backend mit dem START.bat Skript")
    print()

if __name__ == "__main__":
    migrate_database()
