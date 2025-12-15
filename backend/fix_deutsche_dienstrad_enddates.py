"""
Skript zum Berechnen und Setzen fehlender Enddaten für Deutsche Dienstrad Verträge.
Enddatum = Startdatum + 3 Jahre
"""
import sys
from pathlib import Path

# Füge das Backend-Verzeichnis zum Python-Pfad hinzu
sys.path.insert(0, str(Path(__file__).parent))

from database import SessionLocal
from models import Dataset
from datetime import datetime, timedelta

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
    
    # Versuche als Date zu parsen
    try:
        # Versuche verschiedene Formate
        for fmt in ['%Y-%m-%d', '%d.%m.%Y', '%Y-%m-%dT%H:%M:%S', '%Y-%m-%dT%H:%M:%S.%fZ']:
            try:
                dt = datetime.strptime(date_str[:19], fmt)
                return dt.strftime('%Y-%m-%d')
            except ValueError:
                continue
    except Exception:
        pass
    
    return None

def calculate_end_date(start_date_str):
    """Berechnet Enddatum: Startdatum + 3 Jahre"""
    if not start_date_str:
        return None
    
    normalized_start = normalize_date(start_date_str)
    if not normalized_start:
        return None
    
    try:
        start_date = datetime.strptime(normalized_start, '%Y-%m-%d')
        end_date = start_date + timedelta(days=3*365)  # 3 Jahre
        return end_date.strftime('%Y-%m-%d')
    except Exception as e:
        print(f"   ⚠️ Fehler bei Berechnung: {e}")
        return None

def fix_deutsche_dienstrad_enddates():
    """Berechnet und setzt fehlende Enddaten für Deutsche Dienstrad Verträge"""
    db = SessionLocal()
    try:
        # Finde alle Deutsche Dienstrad Datensätze
        datasets = db.query(Dataset).filter(
            Dataset.anbieter.ilike('%deutsche%') | 
            Dataset.anbieter.ilike('%dienstrad%') |
            (Dataset.anbieter == 'Deutsche Dienstrad')
        ).all()
        
        print(f"🔍 Gefunden: {len(datasets)} Deutsche Dienstrad Datensätze")
        print()
        
        updated_count = 0
        skipped_count = 0
        error_count = 0
        
        for dataset in datasets:
            try:
                # Prüfe ob Enddatum fehlt oder ungültig ist
                needs_update = False
                
                if not dataset.ende or dataset.ende.strip() == "":
                    needs_update = True
                    reason = "Enddatum fehlt"
                else:
                    # Prüfe ob Enddatum ungültig ist
                    normalized_end = normalize_date(dataset.ende)
                    if not normalized_end:
                        needs_update = True
                        reason = "Enddatum ungültig"
                
                if needs_update and dataset.start:
                    normalized_start = normalize_date(dataset.start)
                    if normalized_start:
                        end_date = calculate_end_date(normalized_start)
                        if end_date:
                            old_ende = dataset.ende or "fehlt"
                            dataset.ende = end_date
                            updated_count += 1
                            print(f"✅ {dataset.order_id} ({dataset.kunde}): {old_ende} → {end_date}")
                        else:
                            error_count += 1
                            print(f"❌ {dataset.order_id}: Konnte Enddatum nicht berechnen (Start: {dataset.start})")
                    else:
                        skipped_count += 1
                        print(f"⏭️ {dataset.order_id}: Startdatum ungültig ({dataset.start})")
                elif not dataset.start:
                    skipped_count += 1
                    print(f"⏭️ {dataset.order_id}: Kein Startdatum vorhanden")
                else:
                    skipped_count += 1
                    # Enddatum ist bereits vorhanden und gültig
                    normalized_end = normalize_date(dataset.ende)
                    if normalized_end:
                        print(f"ℹ️ {dataset.order_id}: Enddatum bereits vorhanden ({normalized_end})")
            except Exception as e:
                error_count += 1
                print(f"❌ Fehler bei {dataset.order_id}: {e}")
        
        # Speichere Änderungen
        if updated_count > 0:
            db.commit()
            print()
            print(f"✅ {updated_count} Datensätze aktualisiert")
            print(f"⏭️ {skipped_count} Datensätze übersprungen")
            print(f"❌ {error_count} Fehler")
        else:
            print()
            print(f"ℹ️ Keine Updates nötig")
            print(f"⏭️ {skipped_count} Datensätze übersprungen")
            print(f"❌ {error_count} Fehler")
        
    except Exception as e:
        db.rollback()
        print(f"❌ Fehler: {e}")
        import traceback
        traceback.print_exc()
    finally:
        db.close()

if __name__ == "__main__":
    print("=" * 80)
    print("Deutsche Dienstrad Enddatum-Fix")
    print("=" * 80)
    print()
    fix_deutsche_dienstrad_enddates()
    print()
    print("=" * 80)
    print("Fertig!")
    print("=" * 80)

