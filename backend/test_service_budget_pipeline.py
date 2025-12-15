"""
Test-Skript zum Simulieren der gesamten ServiceBudget-Pipeline
Von Excel-Datei → Parsing → Normalisierung → Anzeige
"""

import os
import sys
from pathlib import Path

try:
    import openpyxl
except ImportError:
    print("❌ openpyxl nicht installiert. Installiere es mit: pip install openpyxl")
    sys.exit(1)

# Finde die Excel-Datei
excel_path = Path(__file__).parent.parent / "frontend" / "public" / "merged_jobrad.xlsx"

if not excel_path.exists():
    print(f"❌ Excel-Datei nicht gefunden: {excel_path}")
    sys.exit(1)

print(f"✅ Excel-Datei gefunden: {excel_path}")
print()

# Lade die Excel-Datei
workbook = openpyxl.load_workbook(excel_path, data_only=True)
sheet = workbook.active

# Spalte Y (Index 24, Excel-Spalte 25)
col_y_index = 25
col_kunde_index = 5  # Spalte E (Index 4)

print("=" * 80)
print("TEST: SERVICEBUDGET-PIPELINE SIMULATION")
print("=" * 80)
print()

# Teste verschiedene Fälle
test_cases = [
    ("Lisa Warken", "LAU-4880682"),
    ("Michael Amann", None),
    ("Udo Kirchner", None),
    ("Tim Gubbels", None),  # Hat "302" (Budget)
    ("Justin Rommerskirchen", None),  # Hat "500" (Budget)
]

print("Teste verschiedene Kunden:")
print()

for kunde_name, order_id in test_cases:
    print(f"🔍 Suche nach: {kunde_name}")
    
    # Suche in Excel
    found = False
    for row_num in range(2, sheet.max_row + 1):
        customer_cell = sheet.cell(row=row_num, column=col_kunde_index)
        customer = str(customer_cell.value) if customer_cell.value else ""
        
        if kunde_name.lower() in customer.lower():
            # Prüfe OrderID falls angegeben
            if order_id:
                order_cell = sheet.cell(row=row_num, column=1)
                if str(order_cell.value) != order_id:
                    continue
            
            found = True
            service_budget_cell = sheet.cell(row=row_num, column=col_y_index)
            raw_value = service_budget_cell.value
            
            print(f"  ✅ Gefunden in Zeile {row_num}")
            print(f"     Kunde: {customer}")
            print(f"     OrderID: {sheet.cell(row=row_num, column=1).value}")
            print(f"     ServiceBudget (roh aus Excel): {repr(raw_value)} (Typ: {type(raw_value).__name__})")
            
            # Simuliere JavaScript normalizeServiceBudget Logik
            print(f"     → Simuliere Normalisierung:")
            
            # Schritt 1: Konvertierung zu String (wie in JavaScript)
            if raw_value is None or raw_value == "":
                normalized = "Kein Service-Paket"
                print(f"        Leer → '{normalized}'")
            else:
                value_str = str(raw_value).strip()
                print(f"        String: '{value_str}'")
                
                # Schritt 2: Prüfe auf "X/Y" Format
                import re
                slash_match = re.match(r'(\d+)\s*/\s*(\d+)', value_str)
                if slash_match:
                    open_val = int(slash_match.group(1))
                    max_val = int(slash_match.group(2))
                    normalized = f"{open_val}/{max_val}"
                    print(f"        Format 'X/Y' erkannt → '{normalized}' (Inspektionen)")
                else:
                    # Schritt 3: Extrahiere numerischen Wert
                    numeric_candidate = re.sub(r'[^0-9,.-]', '', value_str).replace(',', '.')
                    try:
                        numeric_value = float(numeric_candidate) if numeric_candidate else None
                        print(f"        Numerischer Wert: {numeric_value}")
                        
                        # Schritt 4: Prüfe auf Budget (>= 500)
                        if numeric_value and numeric_value >= 500:
                            normalized = f"{int(numeric_value):,} €".replace(',', '.')
                            print(f"        Budget (>= 500) → '{normalized}'")
                        # Schritt 5: Prüfe auf Inspektionen (0-3)
                        elif numeric_value is not None and 0 <= numeric_value <= 3:
                            normalized = f"{int(numeric_value)}/3"
                            print(f"        Inspektionen (0-3) → '{normalized}'")
                        else:
                            normalized = "Kein Service-Paket"
                            print(f"        Unbekannt → '{normalized}'")
                    except:
                        normalized = "Kein Service-Paket"
                        print(f"        Fehler beim Parsen → '{normalized}'")
            
            print(f"     ✅ Finaler Wert: '{normalized}'")
            print()
            break
    
    if not found:
        print(f"  ❌ Nicht gefunden")
        print()

print("=" * 80)
print("ZUSAMMENFASSUNG")
print("=" * 80)
print("Die Werte sollten wie folgt normalisiert werden:")
print("  - Leer/None → 'Kein Service-Paket'")
print("  - '3/3' → '3/3' (Inspektionen)")
print("  - '500' → '500 €' (Budget)")
print("  - '302' → '302 €' (Budget)")
print("  - '3' → '3/3' (Inspektionen)")
print()

