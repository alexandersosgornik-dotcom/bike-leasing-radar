"""
Test-Import für Eurorad - liest die Datei direkt und zeigt was wirklich drin steht
"""
import sys
from pathlib import Path
import openpyxl

sys.path.insert(0, str(Path(__file__).parent.parent))

def test_eurorad_import():
    file_path = Path(__file__).parent.parent / "frontend" / "public" / "Eurorad.xlsx"
    
    if not file_path.exists():
        print(f"❌ Datei nicht gefunden: {file_path}")
        return
    
    print("=" * 80)
    print("EURORAD IMPORT TEST")
    print("=" * 80)
    print()
    
    try:
        workbook = openpyxl.load_workbook(file_path, data_only=True)
        sheet = workbook.active
        
        print(f"📋 Arbeitsblatt: {sheet.title}")
        print(f"📊 Zeilen: {sheet.max_row}")
        print(f"📊 Spalten: {sheet.max_column}")
        print()
        
        # Header
        header_row = []
        for col in range(1, sheet.max_column + 1):
            cell_value = sheet.cell(row=1, column=col).value
            header_row.append(cell_value)
        
        # Finde wichtige Spalten-Indizes
        antragsnummer_idx = None
        vorname_idx = None
        nachname_idx = None
        telefon_idx = None
        mobiltelefon_idx = None
        fahrradmodell_idx = None
        
        for i, header in enumerate(header_row):
            if header:
                h_str = str(header).lower().strip()
                if h_str == "antragsnummer":
                    antragsnummer_idx = i
                elif h_str == "vorname":
                    vorname_idx = i
                elif h_str == "nachname":
                    nachname_idx = i
                elif h_str == "telefon" and "mobil" not in h_str:
                    telefon_idx = i
                elif "mobiltelefon" in h_str or ("mobil" in h_str and "telefon" in h_str):
                    mobiltelefon_idx = i
                elif h_str == "fahrradmodell":
                    fahrradmodell_idx = i
        
        print("🔍 Gefundene Spalten-Indizes:")
        print(f"   Antragsnummer: Spalte {antragsnummer_idx + 1 if antragsnummer_idx is not None else 'NICHT GEFUNDEN'}")
        print(f"   Vorname: Spalte {vorname_idx + 1 if vorname_idx is not None else 'NICHT GEFUNDEN'}")
        print(f"   Nachname: Spalte {nachname_idx + 1 if nachname_idx is not None else 'NICHT GEFUNDEN'}")
        print(f"   Telefon: Spalte {telefon_idx + 1 if telefon_idx is not None else 'NICHT GEFUNDEN'} (Index {telefon_idx})")
        print(f"   Mobiltelefon: Spalte {mobiltelefon_idx + 1 if mobiltelefon_idx is not None else 'NICHT GEFUNDEN'} (Index {mobiltelefon_idx})")
        print(f"   Fahrradmodell: Spalte {fahrradmodell_idx + 1 if fahrradmodell_idx is not None else 'NICHT GEFUNDEN'}")
        print()
        
        # Zeige erste 10 Datenzeilen mit allen wichtigen Feldern
        print("📊 ERSTE 10 DATENZEILEN:")
        print("=" * 80)
        
        for row_idx in range(2, min(12, sheet.max_row + 1)):
            antragsnummer = sheet.cell(row=row_idx, column=antragsnummer_idx + 1).value if antragsnummer_idx is not None else None
            vorname = sheet.cell(row=row_idx, column=vorname_idx + 1).value if vorname_idx is not None else None
            nachname = sheet.cell(row=row_idx, column=nachname_idx + 1).value if nachname_idx is not None else None
            
            # Telefon - prüfe beide Spalten
            telefon = None
            if telefon_idx is not None:
                telefon = sheet.cell(row=row_idx, column=telefon_idx + 1).value
            mobiltelefon = None
            if mobiltelefon_idx is not None:
                mobiltelefon = sheet.cell(row=row_idx, column=mobiltelefon_idx + 1).value
            
            fahrradmodell = sheet.cell(row=row_idx, column=fahrradmodell_idx + 1).value if fahrradmodell_idx is not None else None
            
            # Prüfe speziell auf "Christoph Schröteler"
            is_christoph = (vorname and "christoph" in str(vorname).lower()) or (nachname and "schröteler" in str(nachname).lower())
            
            print(f"\nZeile {row_idx}:")
            print(f"   Antragsnummer: {antragsnummer}")
            print(f"   Name: {vorname} {nachname}")
            print(f"   Telefon (Spalte {telefon_idx + 1 if telefon_idx is not None else '?'}): '{telefon}'")
            print(f"   Mobiltelefon (Spalte {mobiltelefon_idx + 1 if mobiltelefon_idx is not None else '?'}): '{mobiltelefon}'")
            print(f"   Fahrradmodell: '{fahrradmodell}'")
            
            if is_christoph:
                print(f"   ⭐⭐⭐ CHRISTOPH SCHRÖTELER GEFUNDEN! ⭐⭐⭐")
                print(f"   → Telefon sollte sein: {telefon}")
                print(f"   → Mobiltelefon sollte sein: {mobiltelefon}")
        
        # Suche speziell nach "Christoph Schröteler"
        print("\n" + "=" * 80)
        print("SUCHE NACH 'CHRISTOPH SCHRÖTELER':")
        print("=" * 80)
        
        found_christoph = False
        for row_idx in range(2, sheet.max_row + 1):
            vorname = sheet.cell(row=row_idx, column=vorname_idx + 1).value if vorname_idx is not None else None
            nachname = sheet.cell(row=row_idx, column=nachname_idx + 1).value if nachname_idx is not None else None
            
            if vorname and "christoph" in str(vorname).lower():
                if nachname and "schröteler" in str(nachname).lower():
                    found_christoph = True
                    antragsnummer = sheet.cell(row=row_idx, column=antragsnummer_idx + 1).value if antragsnummer_idx is not None else None
                    telefon = sheet.cell(row=row_idx, column=telefon_idx + 1).value if telefon_idx is not None else None
                    mobiltelefon = sheet.cell(row=row_idx, column=mobiltelefon_idx + 1).value if mobiltelefon_idx is not None else None
                    fahrradmodell = sheet.cell(row=row_idx, column=fahrradmodell_idx + 1).value if fahrradmodell_idx is not None else None
                    
                    print(f"\n✅ GEFUNDEN in Zeile {row_idx}:")
                    print(f"   Antragsnummer: {antragsnummer}")
                    print(f"   Vorname: {vorname}")
                    print(f"   Nachname: {nachname}")
                    print(f"   Telefon (Index {telefon_idx}): '{telefon}'")
                    print(f"   Mobiltelefon (Index {mobiltelefon_idx}): '{mobiltelefon}'")
                    print(f"   Fahrradmodell: '{fahrradmodell}'")
                    print()
                    print(f"   → VERWENDETE TELEFON: '{telefon if telefon else mobiltelefon}'")
                    break
        
        if not found_christoph:
            print("❌ 'Christoph Schröteler' NICHT gefunden!")
            print("   Prüfe alle Zeilen...")
            for row_idx in range(2, min(50, sheet.max_row + 1)):
                vorname = sheet.cell(row=row_idx, column=vorname_idx + 1).value if vorname_idx is not None else None
                nachname = sheet.cell(row=row_idx, column=nachname_idx + 1).value if nachname_idx is not None else None
                if vorname and "christoph" in str(vorname).lower():
                    print(f"   Zeile {row_idx}: Vorname='{vorname}', Nachname='{nachname}'")
        
        # Zeige alle Spalten-Indizes für Telefon
        print("\n" + "=" * 80)
        print("ALLE SPALTEN MIT 'TELEFON' IM NAMEN:")
        print("=" * 80)
        for i, header in enumerate(header_row):
            if header and "telefon" in str(header).lower():
                print(f"   Spalte {i + 1} (Index {i}): '{header}'")
        
    except Exception as e:
        print(f"❌ Fehler: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    test_eurorad_import()

