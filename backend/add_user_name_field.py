"""
Migrationsskript: Fügt das 'name' Feld zur User-Tabelle hinzu
Führt die Migration nur aus, wenn das Feld noch nicht existiert.
"""

import sqlite3
import os
from pathlib import Path

def migrate_user_name_field():
    """Fügt das 'name' Feld zur User-Tabelle hinzu, falls es noch nicht existiert."""
    
    # Finde die Datenbank-Datei
    db_path = Path(__file__).parent / "sql_app.db"
    
    if not db_path.exists():
        print(f"⚠ Datenbank-Datei nicht gefunden: {db_path}")
        print("   Die Datenbank wird beim nächsten Start automatisch mit dem neuen Feld erstellt.")
        return
    
    print("🔄 Starte Migration: Füge 'name' Feld zur User-Tabelle hinzu...")
    
    try:
        conn = sqlite3.connect(str(db_path))
        cursor = conn.cursor()
        
        # Prüfe, ob das 'name' Feld bereits existiert
        cursor.execute("PRAGMA table_info(users)")
        columns = [column[1] for column in cursor.fetchall()]
        
        if 'name' in columns:
            print("✓ Das 'name' Feld existiert bereits. Keine Migration erforderlich.")
            conn.close()
            return
        
        # Füge das 'name' Feld hinzu
        print("   Füge 'name' Feld zur 'users' Tabelle hinzu...")
        cursor.execute("ALTER TABLE users ADD COLUMN name TEXT")
        conn.commit()
        
        print("✓ Migration erfolgreich abgeschlossen!")
        print("   Das 'name' Feld wurde zur 'users' Tabelle hinzugefügt.")
        
        conn.close()
        
    except Exception as e:
        print(f"❌ Fehler bei der Migration: {e}")
        print("   Bitte prüfen Sie die Fehlermeldung und versuchen Sie es erneut.")
        raise

if __name__ == "__main__":
    migrate_user_name_field()

