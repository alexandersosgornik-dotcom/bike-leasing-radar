"""
Prüft die Datumsformate in der Datenbank für Deutsche Dienstrad Verträge
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from database import SessionLocal
from models import Dataset

def check_dates():
    db = SessionLocal()
    try:
        datasets = db.query(Dataset).filter(
            Dataset.anbieter.ilike('%deutsche%') | 
            Dataset.anbieter.ilike('%dienstrad%') |
            (Dataset.anbieter == 'Deutsche Dienstrad')
        ).limit(10).all()
        
        print("Prüfe erste 10 Deutsche Dienstrad Datensätze:")
        print("=" * 80)
        
        for d in datasets:
            print(f"\nOrderID: {d.order_id}")
            print(f"  Kunde: {d.kunde}")
            print(f"  Start (roh): '{d.start}' (Typ: {type(d.start).__name__})")
            print(f"  Ende (roh): '{d.ende}' (Typ: {type(d.ende).__name__})")
            
            # Prüfe Format
            if d.start:
                if '.' in str(d.start):
                    print(f"  ⚠️ Startdatum im DE-Format!")
                elif '-' in str(d.start):
                    print(f"  ✅ Startdatum im ISO-Format")
            
            if d.ende:
                if '.' in str(d.ende):
                    print(f"  ⚠️ Enddatum im DE-Format!")
                elif '-' in str(d.ende):
                    print(f"  ✅ Enddatum im ISO-Format")
            else:
                print(f"  ❌ Enddatum fehlt!")
        
    finally:
        db.close()

if __name__ == "__main__":
    check_dates()

