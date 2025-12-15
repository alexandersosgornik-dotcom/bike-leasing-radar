"""
Analysiert die Eurorad.xlsx Datei und zeigt die Struktur
"""
import sys
from pathlib import Path
import openpyxl

sys.path.insert(0, str(Path(__file__).parent.parent))

def analyze_eurorad():
    file_path = Path(__file__).parent.parent / "frontend" / "public" / "Eurorad.xlsx"
    
    if not file_path.exists():
        print(f"❌ Datei nicht gefunden: {file_path}")
        return
    
    print("=" * 80)
    print("Eurorad.xlsx Analyse")
    print("=" * 80)
    print()
    
    try:
        workbook = openpyxl.load_workbook(file_path, data_only=True)
        sheet = workbook.active
        
        print(f"📋 Arbeitsblatt: {sheet.title}")
        print(f"📊 Anzahl Zeilen: {sheet.max_row}")
        print(f"📊 Anzahl Spalten: {sheet.max_column}")
        print()
        
        # Lese Header (erste Zeile)
        header_row = []
        for col in range(1, sheet.max_column + 1):
            cell_value = sheet.cell(row=1, column=col).value
            header_row.append(cell_value)
        
        print("📋 Header-Spalten:")
        for i, header in enumerate(header_row, 1):
            print(f"   {i:2d}. {header}")
        print()
        
        # Zeige erste 5 Datenzeilen
        print("📊 Erste 5 Datenzeilen:")
        print("-" * 80)
        for row_idx in range(2, min(7, sheet.max_row + 1)):
            print(f"\nZeile {row_idx}:")
            for col_idx, header in enumerate(header_row, 1):
                if header:  # Nur wenn Header vorhanden
                    cell_value = sheet.cell(row=row_idx, column=col_idx).value
                    if cell_value is not None:
                        # Kürze lange Werte
                        value_str = str(cell_value)
                        if len(value_str) > 50:
                            value_str = value_str[:47] + "..."
                        print(f"   {header}: {value_str}")
        print()
        
        # Zähle nicht-leere Zeilen
        data_rows = 0
        for row_idx in range(2, sheet.max_row + 1):
            has_data = False
            for col_idx in range(1, sheet.max_column + 1):
                cell_value = sheet.cell(row=row_idx, column=col_idx).value
                if cell_value is not None and str(cell_value).strip():
                    has_data = True
                    break
            if has_data:
                data_rows += 1
        
        print(f"✅ Datenzeilen (mit Inhalt): {data_rows}")
        print()
        
    except Exception as e:
        print(f"❌ Fehler beim Lesen der Datei: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    analyze_eurorad()

