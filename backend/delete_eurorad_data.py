"""
Löscht alle Eurorad-Datensätze aus der Datenbank
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from database import SessionLocal
from models import Dataset

def delete_eurorad_data():
    """Löscht alle Eurorad Datensätze"""
    db = SessionLocal()
    try:
        # Finde alle Eurorad Datensätze
        datasets = db.query(Dataset).filter(
            Dataset.anbieter.ilike('%eurorad%') | 
            (Dataset.anbieter == 'Eurorad')
        ).all()
        
        count = len(datasets)
        print(f"🔍 Gefunden: {count} Eurorad Datensätze")
        
        if count == 0:
            print("ℹ️ Keine Eurorad-Daten zum Löschen gefunden")
            return
        
        print()
        print("⚠️ WARNUNG: Alle folgenden Datensätze werden gelöscht:")
        print("-" * 80)
        for i, dataset in enumerate(datasets[:20], 1):  # Zeige erste 20
            print(f"  {i}. {dataset.order_id} - {dataset.kunde or 'Kein Name'} ({dataset.anbieter})")
        if count > 20:
            print(f"  ... und {count - 20} weitere")
        print("-" * 80)
        print()
        
        # Lösche alle
        deleted_count = 0
        for dataset in datasets:
            try:
                db.delete(dataset)
                deleted_count += 1
            except Exception as e:
                print(f"  ⚠️ Fehler beim Löschen von {dataset.order_id}: {e}")
        
        db.commit()
        
        print(f"✅ {deleted_count} von {count} Eurorad-Datensätzen erfolgreich gelöscht")
        
        # Prüfe ob noch welche vorhanden sind
        remaining = db.query(Dataset).filter(
            Dataset.anbieter.ilike('%eurorad%') | 
            (Dataset.anbieter == 'Eurorad')
        ).count()
        
        if remaining > 0:
            print(f"⚠️ {remaining} Eurorad-Datensätze sind noch vorhanden!")
        else:
            print(f"✅ Alle Eurorad-Datensätze wurden gelöscht!")
        
    except Exception as e:
        db.rollback()
        print(f"❌ Fehler: {e}")
        import traceback
        traceback.print_exc()
    finally:
        db.close()

if __name__ == "__main__":
    print("=" * 80)
    print("Eurorad-Daten löschen")
    print("=" * 80)
    print()
    delete_eurorad_data()
    print()
    print("=" * 80)
    print("Fertig!")
    print("=" * 80)

