"""
Test-Skript: Prüft ServiceBudget für Lisa Warken
Von Excel → Backend → Frontend
"""

import os
import sys
from pathlib import Path
import sqlite3

try:
    import openpyxl
except ImportError:
    print("❌ openpyxl nicht installiert")
    sys.exit(1)

excel_path = Path(__file__).parent.parent / "frontend" / "public" / "merged_jobrad.xlsx"
db_path = Path(__file__).parent / "sql_app.db"

print("=" * 80)
print("TEST: Lisa Warken ServiceBudget")
print("=" * 80)
print()

# 1. Lese Excel
print("1️⃣ Excel-Datei:")
workbook = openpyxl.load_workbook(excel_path, data_only=True)
sheet = workbook.active

lisa_row = None
for row_num in range(2, sheet.max_row + 1):
    customer = str(sheet.cell(row=row_num, column=5).value or "")
    if "lisa" in customer.lower() and "warken" in customer.lower():
        lisa_row = row_num
        order_id = sheet.cell(row=row_num, column=1).value
        service_budget_excel = sheet.cell(row=row_num, column=25).value  # Spalte Y
        print(f"   ✅ Gefunden in Zeile {row_num}")
        print(f"   OrderID: {order_id}")
        print(f"   ServiceBudget (Spalte Y): {repr(service_budget_excel)} (Typ: {type(service_budget_excel).__name__})")
        break

if not lisa_row:
    print("   ❌ Nicht gefunden")
    sys.exit(1)

print()

# 2. Prüfe Datenbank
print("2️⃣ Datenbank:")
conn = sqlite3.connect(str(db_path))
cursor = conn.cursor()

cursor.execute("SELECT id, order_id, service_budget FROM datasets WHERE order_id = ?", (order_id,))
db_row = cursor.fetchone()

if db_row:
    db_id, db_order_id, db_service_budget = db_row
    print(f"   ✅ Datensatz gefunden:")
    print(f"   ID: {db_id}")
    print(f"   OrderID: {db_order_id}")
    print(f"   ServiceBudget: {repr(db_service_budget)} (Typ: {type(db_service_budget).__name__})")
    
    # Vergleich
    print()
    print("3️⃣ Vergleich:")
    excel_str = str(service_budget_excel) if service_budget_excel else "None"
    db_str = str(db_service_budget) if db_service_budget else "None"
    
    if excel_str == db_str:
        print(f"   ✅ Übereinstimmung: {repr(excel_str)}")
    else:
        print(f"   ❌ KEINE Übereinstimmung!")
        print(f"   Excel: {repr(excel_str)}")
        print(f"   DB:    {repr(db_str)}")
        print()
        print("   → ServiceBudget muss aktualisiert werden!")
        
        # Update direkt in DB
        print()
        print("4️⃣ Reparatur:")
        response = input(f"   Möchten Sie ServiceBudget auf '{excel_str}' setzen? (ja/nein): ")
        if response.lower() in ['ja', 'j', 'yes', 'y']:
            cursor.execute("UPDATE datasets SET service_budget = ? WHERE id = ?", (excel_str, db_id))
            conn.commit()
            print(f"   ✅ ServiceBudget aktualisiert auf: {repr(excel_str)}")
            
            # Prüfe nochmal
            cursor.execute("SELECT service_budget FROM datasets WHERE id = ?", (db_id,))
            updated = cursor.fetchone()[0]
            print(f"   Verifizierung: {repr(updated)}")
        else:
            print("   Abgebrochen")
else:
    print(f"   ⚠️ Datensatz nicht gefunden (OrderID: {order_id})")
    print("   → Datensatz muss zuerst importiert werden")

conn.close()

print()
print("=" * 80)

























