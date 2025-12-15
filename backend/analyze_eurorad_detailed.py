"""
Detaillierte Analyse der Eurorad.xlsx Datei
"""
import sys
from pathlib import Path
import openpyxl

sys.path.insert(0, str(Path(__file__).parent.parent))

def analyze_eurorad_detailed():
    file_path = Path(__file__).parent.parent / "frontend" / "public" / "Eurorad.xlsx"
    
    if not file_path.exists():
        print(f"Datei nicht gefunden: {file_path}")
        return
    
    try:
        workbook = openpyxl.load_workbook(file_path, data_only=True)
        sheet = workbook.active
        
        print("=" * 80)
        print("EURORAD.XLSX - DETAILLIERTE ANALYSE")
        print("=" * 80)
        print()
        print(f"Arbeitsblatt: {sheet.title}")
        print(f"Zeilen: {sheet.max_row}")
        print(f"Spalten: {sheet.max_column}")
        print()
        
        # Header
        header_row = []
        for col in range(1, sheet.max_column + 1):
            cell_value = sheet.cell(row=1, column=col).value
            header_row.append(cell_value)
        
        print("HEADER-SPALTEN:")
        for i, header in enumerate(header_row, 1):
            if header:
                print(f"  {i:2d}. {header}")
        print()
        
        # Zeige erste 3 Datenzeilen mit allen wichtigen Feldern
        print("ERSTE 3 DATENZEILEN (vollständig):")
        print("=" * 80)
        
        important_cols = {
            'Antragsnummer': None,
            'Vorname': None,
            'Nachname': None,
            'Personalnummer': None,
            'Rahmennummer': None,
            'Leasingbeginn': None,
            'Leasingende': None,
            'Fahrradmodell': None,
            'Hersteller': None,
            'Fahrradtyp': None,
            'Kunde Firmenname': None,
            'Postleitzahl': None,
            'Stadt': None,
            'Telefon': None,
            'E-Mail-Adresse Mitarbeitende': None,
            'Monatl. Leasingrate (netto)': None,
            'Status': None,
        }
        
        # Finde Spalten-Indizes
        for idx, header in enumerate(header_row):
            if header:
                header_str = str(header).strip()
                for key in important_cols.keys():
                    if key.lower() in header_str.lower() or header_str.lower() in key.lower():
                        important_cols[key] = idx
                        break
        
        print("Gefundene Spalten-Indizes:")
        for key, idx in important_cols.items():
            if idx is not None:
                print(f"  {key}: Spalte {idx + 1} ({header_row[idx]})")
        print()
        
        # Zeige Daten
        for row_idx in range(2, min(5, sheet.max_row + 1)):
            print(f"\nZEILE {row_idx}:")
            print("-" * 80)
            for key, col_idx in important_cols.items():
                if col_idx is not None:
                    cell_value = sheet.cell(row=row_idx, column=col_idx + 1).value
                    if cell_value is not None:
                        value_str = str(cell_value).strip()
                        if len(value_str) > 60:
                            value_str = value_str[:57] + "..."
                        print(f"  {key:30s}: {value_str}")
            print()
        
        # Zähle nicht-leere Zeilen
        data_rows = 0
        for row_idx in range(2, sheet.max_row + 1):
            has_data = False
            for col_idx in range(1, min(10, sheet.max_column + 1)):  # Prüfe erste 10 Spalten
                cell_value = sheet.cell(row=row_idx, column=col_idx).value
                if cell_value is not None and str(cell_value).strip():
                    has_data = True
                    break
            if has_data:
                data_rows += 1
        
        print(f"\nDatenzeilen (mit Inhalt): {data_rows}")
        
    except Exception as e:
        print(f"Fehler: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    analyze_eurorad_detailed()

