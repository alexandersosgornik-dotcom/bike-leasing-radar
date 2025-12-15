"""
Test-Skript zum Analysieren der merged_jobrad.xlsx Datei
Prüft speziell Spalte Y (Index 24) für ServiceBudget-Werte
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
possible_paths = [
    Path(__file__).parent.parent / "frontend" / "public" / "merged_jobrad.xlsx",
    Path(__file__).parent.parent / "merged_jobrad.xlsx",
    Path(__file__).parent / "merged_jobrad.xlsx",
]

excel_path = None
for path in possible_paths:
    if path.exists():
        excel_path = path
        break

if not excel_path:
    print("❌ merged_jobrad.xlsx nicht gefunden in:")
    for path in possible_paths:
        print(f"   - {path}")
    sys.exit(1)

print(f"✅ Excel-Datei gefunden: {excel_path}")
print()

# Lade die Excel-Datei
try:
    workbook = openpyxl.load_workbook(excel_path, data_only=True)
    sheet = workbook.active
    print(f"✅ Excel-Datei geladen. Arbeitsblatt: {sheet.title}")
    print(f"   Zeilen: {sheet.max_row}, Spalten: {sheet.max_column}")
    print()
except Exception as e:
    print(f"❌ Fehler beim Laden der Excel-Datei: {e}")
    sys.exit(1)

# Zeige Header-Zeile (Zeile 1)
print("=" * 80)
print("HEADER-ZEILE (Zeile 1):")
print("=" * 80)
header_row = []
for col in range(1, min(sheet.max_column + 1, 30)):  # Erste 30 Spalten
    cell = sheet.cell(row=1, column=col)
    header_value = cell.value
    col_letter = openpyxl.utils.get_column_letter(col)
    header_row.append(header_value)
    if header_value:
        print(f"  Spalte {col_letter} (Index {col-1}): {repr(header_value)}")
print()

# Prüfe speziell Spalte Y (Index 24, Excel-Spalte 25)
col_y_index = 25  # Excel-Spalte Y ist Spalte 25 (1-basiert)
col_y_letter = "Y"
header_y = sheet.cell(row=1, column=col_y_index).value
print("=" * 80)
print(f"SPALTE Y (Index 24, Excel-Spalte {col_y_index}):")
print("=" * 80)
print(f"  Header: {repr(header_y)}")
print()

# Zeige erste 20 Datenzeilen aus Spalte Y
print("=" * 80)
print("ERSTE 20 WERTE AUS SPALTE Y:")
print("=" * 80)
non_empty_count = 0
for row_num in range(2, min(22, sheet.max_row + 1)):  # Zeilen 2-21
    cell = sheet.cell(row=row_num, column=col_y_index)
    value = cell.value
    value_type = type(value).__name__
    
    # Zeige auch Kundenname aus Spalte E (Index 4) für Referenz
    customer_cell = sheet.cell(row=row_num, column=5)  # Spalte E
    customer = customer_cell.value if customer_cell.value else ""
    
    if value is not None and value != "":
        non_empty_count += 1
        print(f"  Zeile {row_num} ({customer[:30] if customer else 'N/A'}): {repr(value)} (Typ: {value_type})")
    else:
        print(f"  Zeile {row_num} ({customer[:30] if customer else 'N/A'}): LEER oder None")

print()
print(f"  → {non_empty_count} von 20 Zeilen haben Werte in Spalte Y")
print()

# Suche nach "Lisa Warken" speziell
print("=" * 80)
print("SUCHE NACH 'LISA WARKEN':")
print("=" * 80)
found = False
for row_num in range(2, sheet.max_row + 1):
    customer_cell = sheet.cell(row=row_num, column=5)  # Spalte E (Kunde)
    customer = str(customer_cell.value) if customer_cell.value else ""
    
    if "lisa" in customer.lower() and "warken" in customer.lower():
        found = True
        service_budget_cell = sheet.cell(row=row_num, column=col_y_index)
        service_budget = service_budget_cell.value
        order_id_cell = sheet.cell(row=row_num, column=1)  # Spalte A
        order_id = order_id_cell.value if order_id_cell.value else "N/A"
        
        print(f"  ✅ Gefunden in Zeile {row_num}:")
        print(f"     Kunde: {customer}")
        print(f"     OrderID: {order_id}")
        print(f"     ServiceBudget (Spalte Y): {repr(service_budget)} (Typ: {type(service_budget).__name__})")
        break

if not found:
    print("  ⚠️ 'Lisa Warken' nicht gefunden")

print()
print("=" * 80)
print("ZUSAMMENFASSUNG:")
print("=" * 80)
print(f"  Excel-Datei: {excel_path}")
print(f"  Spalte Y Header: {repr(header_y)}")
print(f"  Spalte Y Index: {col_y_index - 1} (0-basiert) / {col_y_index} (1-basiert)")
print(f"  Nicht-leere Werte in ersten 20 Zeilen: {non_empty_count}/20")
print()

