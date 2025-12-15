"""
Migrationsskript: Ändert service_budget von Float zu String
"""

import sqlite3
import os
from pathlib import Path

def migrate_service_budget_to_string():
    """Ändert service_budget Spalte von REAL (Float) zu TEXT (String)."""
    
    # Finde die Datenbank-Datei
    db_path = Path(__file__).parent / "sql_app.db"
    
    if not db_path.exists():
        print(f"⚠ Datenbank-Datei nicht gefunden: {db_path}")
        print("   Die Datenbank wird beim nächsten Start automatisch mit dem neuen Typ erstellt.")
        return
    
    print("🔄 Starte Migration: Ändere service_budget von Float zu String...")
    
    try:
        conn = sqlite3.connect(str(db_path))
        cursor = conn.cursor()
        
        # Prüfe aktuellen Typ
        cursor.execute("PRAGMA table_info(datasets)")
        columns = cursor.fetchall()
        service_budget_col = [col for col in columns if col[1] == 'service_budget']
        
        if not service_budget_col:
            print("⚠ service_budget Spalte nicht gefunden. Wird beim nächsten Start erstellt.")
            conn.close()
            return
        
        current_type = service_budget_col[0][2].upper()
        print(f"   Aktueller Typ: {current_type}")
        
        if current_type in ['TEXT', 'VARCHAR', 'STRING']:
            print("✓ service_budget ist bereits String. Keine Migration erforderlich.")
            conn.close()
            return
        
        # SQLite unterstützt kein ALTER COLUMN direkt
        # Wir müssen die Tabelle neu erstellen
        print("   Erstelle temporäre Tabelle...")
        
        # 1. Erstelle neue Tabelle mit String-Typ
        cursor.execute("""
            CREATE TABLE datasets_new (
                id INTEGER PRIMARY KEY,
                order_id TEXT UNIQUE,
                kundennummer TEXT,
                kunde TEXT,
                unternehmen TEXT,
                telefon TEXT,
                email TEXT,
                ort TEXT,
                plz TEXT,
                start TEXT,
                ende TEXT,
                leasingrate REAL,
                anbieter TEXT,
                produkt TEXT,
                marke TEXT,
                fahrradtyp TEXT,
                rahmennummer TEXT UNIQUE,
                service_termin TEXT,
                geschaetzter_aufwand TEXT,
                geschaetzte_kosten TEXT,
                service_budget TEXT,
                letzte_inspektion TEXT,
                service_status TEXT,
                beratungstermin_datum TEXT,
                beratungstermin_erinnerung TEXT,
                status TEXT,
                mitarbeiter TEXT,
                notizen TEXT,
                historie TEXT,
                is_locked INTEGER DEFAULT 0,
                locked_at TEXT,
                locked_by_user_id INTEGER,
                created_at TEXT NOT NULL,
                updated_at TEXT
            )
        """)
        
        # 2. Kopiere Daten (konvertiere service_budget von Float zu String)
        print("   Kopiere Daten und konvertiere service_budget...")
        cursor.execute("""
            INSERT INTO datasets_new 
            SELECT 
                id, order_id, kundennummer, kunde, unternehmen, telefon, email, ort, plz,
                start, ende, leasingrate, anbieter, produkt, marke, fahrradtyp, rahmennummer,
                service_termin, geschaetzter_aufwand, geschaetzte_kosten,
                CASE 
                    WHEN service_budget IS NULL THEN NULL
                    ELSE CAST(service_budget AS TEXT)
                END as service_budget,
                letzte_inspektion, service_status,
                beratungstermin_datum, beratungstermin_erinnerung,
                status, mitarbeiter, notizen, historie,
                is_locked, locked_at, locked_by_user_id, created_at, updated_at
            FROM datasets
        """)
        
        # 3. Lösche alte Tabelle
        print("   Lösche alte Tabelle...")
        cursor.execute("DROP TABLE datasets")
        
        # 4. Benenne neue Tabelle um
        print("   Benenne neue Tabelle um...")
        cursor.execute("ALTER TABLE datasets_new RENAME TO datasets")
        
        # 5. Erstelle Indizes neu
        print("   Erstelle Indizes neu...")
        cursor.execute("CREATE INDEX IF NOT EXISTS ix_datasets_order_id ON datasets(order_id)")
        cursor.execute("CREATE INDEX IF NOT EXISTS ix_datasets_kundennummer ON datasets(kundennummer)")
        cursor.execute("CREATE INDEX IF NOT EXISTS ix_datasets_kunde ON datasets(kunde)")
        cursor.execute("CREATE INDEX IF NOT EXISTS ix_datasets_rahmennummer ON datasets(rahmennummer)")
        
        conn.commit()
        print("✓ Migration erfolgreich abgeschlossen!")
        print("   service_budget ist jetzt TEXT (String) statt REAL (Float).")
        
        conn.close()
        
    except Exception as e:
        print(f"❌ Fehler bei der Migration: {e}")
        print("   Bitte prüfen Sie die Fehlermeldung und versuchen Sie es erneut.")
        raise

if __name__ == "__main__":
    migrate_service_budget_to_string()

