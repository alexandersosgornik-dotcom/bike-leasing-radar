"""
Test-Skript zum Simulieren der gesamten Import-Pipeline
Prüft, ob ServiceBudget korrekt aus Excel gelesen und ins Backend geschrieben wird
"""

import os
import sys
from pathlib import Path
import sqlite3
import json

try:
    import openpyxl
except ImportError:
    print("❌ openpyxl nicht installiert. Installiere es mit: pip install openpyxl")
    sys.exit(1)

# Finde die Excel-Datei
excel_path = Path(__file__).parent.parent / "frontend" / "public" / "merged_jobrad.xlsx"
db_path = Path(__file__).parent / "sql_app.db"

if not excel_path.exists():
    print(f"❌ Excel-Datei nicht gefunden: {excel_path}")
    sys.exit(1)

if not db_path.exists():
    print(f"❌ Datenbank nicht gefunden: {db_path}")
    sys.exit(1)

print("=" * 80)
print("TEST: SERVICEBUDGET IMPORT-PIPELINE")
print("=" * 80)
print()

# 1. Lese Excel-Datei
print("1️⃣ Lese Excel-Datei...")
workbook = openpyxl.load_workbook(excel_path, data_only=True)
sheet = workbook.active

col_y_index = 25  # Spalte Y
col_kunde_index = 5  # Spalte E

# Suche nach "Lisa Warken"
print("   Suche nach 'Lisa Warken'...")
lisa_row = None
for row_num in range(2, sheet.max_row + 1):
    customer = str(sheet.cell(row=row_num, column=col_kunde_index).value or "")
    if "lisa" in customer.lower() and "warken" in customer.lower():
        lisa_row = row_num
        order_id = sheet.cell(row=row_num, column=1).value
        service_budget_excel = sheet.cell(row=row_num, column=col_y_index).value
        print(f"   ✅ Gefunden in Zeile {row_num}")
        print(f"      OrderID: {order_id}")
        print(f"      ServiceBudget (aus Excel): {repr(service_budget_excel)} (Typ: {type(service_budget_excel).__name__})")
        break

if not lisa_row:
    print("   ❌ 'Lisa Warken' nicht gefunden")
    sys.exit(1)

print()

# 2. Prüfe Datenbank
print("2️⃣ Prüfe Datenbank...")
conn = sqlite3.connect(str(db_path))
cursor = conn.cursor()

# Prüfe, ob Datensatz existiert
cursor.execute("SELECT id, order_id, service_budget FROM datasets WHERE order_id = ?", (order_id,))
db_row = cursor.fetchone()

if db_row:
    db_id, db_order_id, db_service_budget = db_row
    print(f"   ✅ Datensatz gefunden in Datenbank:")
    print(f"      ID: {db_id}")
    print(f"      OrderID: {db_order_id}")
    print(f"      ServiceBudget (in DB): {repr(db_service_budget)} (Typ: {type(db_service_budget).__name__})")
    
    # Vergleich
    print()
    print("3️⃣ Vergleich:")
    print(f"   Excel: {repr(service_budget_excel)}")
    print(f"   DB:    {repr(db_service_budget)}")
    
    if str(service_budget_excel) == str(db_service_budget):
        print("   ✅ ServiceBudget stimmt überein!")
    else:
        print("   ❌ ServiceBudget stimmt NICHT überein!")
        print(f"      Erwartet: {repr(service_budget_excel)}")
        print(f"      Tatsächlich: {repr(db_service_budget)}")
else:
    print(f"   ⚠️ Datensatz mit OrderID '{order_id}' nicht in Datenbank gefunden")
    print("      → Datensatz wurde möglicherweise noch nicht importiert")

print()

# 4. Prüfe weitere Datensätze
print("4️⃣ Prüfe weitere Datensätze...")
cursor.execute("SELECT order_id, service_budget FROM datasets WHERE service_budget IS NOT NULL LIMIT 10")
rows = cursor.fetchall()

if rows:
    print(f"   Gefunden {len(rows)} Datensätze mit ServiceBudget:")
    for order_id_db, service_budget_db in rows:
        print(f"      {order_id_db}: {repr(service_budget_db)}")
else:
    print("   ⚠️ Keine Datensätze mit ServiceBudget gefunden")

print()

# 5. Prüfe Datentyp der Spalte
print("5️⃣ Prüfe Datentyp der service_budget Spalte...")
cursor.execute("PRAGMA table_info(datasets)")
columns = cursor.fetchall()
for col in columns:
    if col[1] == 'service_budget':
        print(f"   Spalte: {col[1]}")
        print(f"   Typ: {col[2]}")
        if col[2].upper() in ['TEXT', 'VARCHAR', 'STRING']:
            print("   ✅ Typ ist korrekt (TEXT/String)")
        else:
            print(f"   ❌ Typ ist falsch! Sollte TEXT sein, ist aber {col[2]}")

conn.close()

print()
print("=" * 80)
print("ZUSAMMENFASSUNG")
print("=" * 80)
print("Wenn ServiceBudget nicht übereinstimmt, könnte das Problem sein:")
print("  1. Import wurde nicht durchgeführt")
print("  2. ServiceBudget wird nicht korrekt aus Excel gelesen")
print("  3. ServiceBudget wird nicht korrekt ins Backend geschrieben")
print("  4. Datentyp der Spalte ist falsch (sollte TEXT sein)")
print()

