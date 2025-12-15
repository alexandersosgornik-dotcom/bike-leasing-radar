"""
Skript zum Normalisieren der Startdaten für Deutsche Dienstrad Verträge.
Konvertiert DE-Format (2.9.2025) zu ISO-Format (2025-09-02)
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from database import SessionLocal
from models import Dataset

def normalize_date(date_str):
    """Normalisiert Datum zu ISO-Format (YYYY-MM-DD)"""
    if not date_str:
        return None
    
    date_str = str(date_str).strip()
    
    # Bereits ISO-Format?
    if len(date_str) >= 10 and date_str[4] == '-' and date_str[7] == '-':
        return date_str[:10]
    
    # DE-Format? "2.9.2025" oder "02.09.2025"
    if '.' in date_str:
        parts = date_str.split('.')
        if len(parts) == 3:
            try:
                day = int(parts[0])
                month = int(parts[1])
                year = int(parts[2])
                if 2000 <= year <= 2100:
                    return f"{year}-{month:02d}-{day:02d}"
            except ValueError:
                pass
    
    # ISO mit Zeit? "2025-09-02T23:00:00.000000Z"
    if 'T' in date_str:
        return date_str.split('T')[0]
    
    return None

def fix_deutsche_dienstrad_startdates():
    """Normalisiert Startdaten für Deutsche Dienstrad Verträge"""
    db = SessionLocal()
    try:
        datasets = db.query(Dataset).filter(
            Dataset.anbieter.ilike('%deutsche%') | 
            Dataset.anbieter.ilike('%dienstrad%') |
            (Dataset.anbieter == 'Deutsche Dienstrad')
        ).all()
        
        print(f"🔍 Gefunden: {len(datasets)} Deutsche Dienstrad Datensätze")
        print()
        
        updated_count = 0
        skipped_count = 0
        
        for dataset in datasets:
            if dataset.start:
                normalized = normalize_date(dataset.start)
                if normalized and normalized != dataset.start:
                    old_start = dataset.start
                    dataset.start = normalized
                    updated_count += 1
                    print(f"✅ {dataset.order_id}: {old_start} → {normalized}")
                else:
                    skipped_count += 1
            else:
                skipped_count += 1
        
        if updated_count > 0:
            db.commit()
            print()
            print(f"✅ {updated_count} Startdaten normalisiert")
            print(f"⏭️ {skipped_count} übersprungen")
        else:
            print(f"ℹ️ Keine Updates nötig")
        
    except Exception as e:
        db.rollback()
        print(f"❌ Fehler: {e}")
        import traceback
        traceback.print_exc()
    finally:
        db.close()

if __name__ == "__main__":
    print("=" * 80)
    print("Deutsche Dienstrad Startdatum-Normalisierung")
    print("=" * 80)
    print()
    fix_deutsche_dienstrad_startdates()
    print()
    print("=" * 80)
    print("Fertig!")
    print("=" * 80)

