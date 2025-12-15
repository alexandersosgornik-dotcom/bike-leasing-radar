"""
Migrationsskript: Fügt das 'service_informationen' Feld zur Dataset-Tabelle hinzu
Führt die Migration nur aus, wenn das Feld noch nicht existiert.
"""

import sqlite3
import os
from pathlib import Path

def migrate_service_informationen_field():
    """Fügt das 'service_informationen' Feld zur Dataset-Tabelle hinzu, falls es noch nicht existiert."""
    
    # Finde die Datenbank-Datei
    db_path = Path(__file__).parent / "sql_app.db"
    
    if not db_path.exists():
        print(f"⚠ Datenbank-Datei nicht gefunden: {db_path}")
        print("   Die Datenbank wird beim nächsten Start automatisch mit dem neuen Feld erstellt.")
        return
    
    print("🔄 Starte Migration: Füge 'service_informationen' Feld zur Dataset-Tabelle hinzu...")
    
    try:
        conn = sqlite3.connect(str(db_path))
        cursor = conn.cursor()
        
        # Prüfe, ob das 'service_informationen' Feld bereits existiert
        cursor.execute("PRAGMA table_info(datasets)")
        columns = [column[1] for column in cursor.fetchall()]
        
        if 'service_informationen' in columns:
            print("✓ Das 'service_informationen' Feld existiert bereits. Keine Migration erforderlich.")
            conn.close()
            return
        
        # Füge das 'service_informationen' Feld hinzu
        print("   Füge 'service_informationen' Feld zur 'datasets' Tabelle hinzu...")
        cursor.execute("ALTER TABLE datasets ADD COLUMN service_informationen TEXT")
        conn.commit()
        
        print("✓ Migration erfolgreich abgeschlossen!")
        print("   Das 'service_informationen' Feld wurde zur 'datasets' Tabelle hinzugefügt.")
        
        conn.close()
        
    except Exception as e:
        print(f"❌ Fehler bei der Migration: {e}")
        print("   Bitte prüfen Sie die Fehlermeldung und versuchen Sie es erneut.")
        raise

if __name__ == "__main__":
    migrate_service_informationen_field()











