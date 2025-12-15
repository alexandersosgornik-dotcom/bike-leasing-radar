"""
Skript: Importiert ServiceBudget-Werte direkt aus Excel in die Datenbank
Repariert alle ServiceBudget-Werte basierend auf der Excel-Datei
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

if not excel_path.exists():
    print(f"❌ Excel-Datei nicht gefunden: {excel_path}")
    sys.exit(1)

if not db_path.exists():
    print(f"❌ Datenbank nicht gefunden: {db_path}")
    sys.exit(1)

print("=" * 80)
print("IMPORT: ServiceBudget aus Excel in Datenbank")
print("=" * 80)
print()

# Lade Excel
workbook = openpyxl.load_workbook(excel_path, data_only=True)
sheet = workbook.active

# Verbinde mit Datenbank
conn = sqlite3.connect(str(db_path))
cursor = conn.cursor()

# Erstelle Mapping: OrderID -> ServiceBudget aus Excel
excel_mapping = {}
for row_num in range(2, sheet.max_row + 1):
    order_id = sheet.cell(row=row_num, column=1).value  # Spalte A
    service_budget = sheet.cell(row=row_num, column=25).value  # Spalte Y
    
    if order_id:
        order_id_str = str(order_id).strip()
        if service_budget is not None and service_budget != "":
            excel_mapping[order_id_str] = str(service_budget).strip()
        else:
            excel_mapping[order_id_str] = None  # Leer = kein Service-Paket

print(f"📊 Excel-Datei gelesen: {len(excel_mapping)} Datensätze mit OrderID gefunden")
print()

# Lade alle Datensätze aus DB
cursor.execute("SELECT id, order_id, service_budget FROM datasets")
db_datasets = cursor.fetchall()

print(f"📊 Datenbank: {len(db_datasets)} Datensätze gefunden")
print()

# Update ServiceBudget für alle Datensätze, die in Excel vorhanden sind
updated_count = 0
not_found_count = 0
unchanged_count = 0

for db_id, db_order_id, db_service_budget in db_datasets:
    if not db_order_id:
        continue
    
    db_order_id_str = str(db_order_id).strip()
    
    if db_order_id_str in excel_mapping:
        excel_service_budget = excel_mapping[db_order_id_str]
        
        # Prüfe, ob Update nötig ist
        db_value = str(db_service_budget) if db_service_budget else None
        
        if excel_service_budget != db_value:
            # Update nötig
            cursor.execute(
                "UPDATE datasets SET service_budget = ? WHERE id = ?",
                (excel_service_budget, db_id)
            )
            updated_count += 1
            
            # Zeige erste 10 Updates
            if updated_count <= 10:
                print(f"   ✅ {db_order_id_str}: {repr(db_value)} → {repr(excel_service_budget)}")
        else:
            unchanged_count += 1
    else:
        not_found_count += 1

conn.commit()

print()
print("=" * 80)
print("ZUSAMMENFASSUNG:")
print("=" * 80)
print(f"   ✅ Aktualisiert: {updated_count}")
print(f"   ⏭️  Unverändert: {unchanged_count}")
print(f"   ⚠️  Nicht in Excel gefunden: {not_found_count}")
print()

# Prüfe Lisa Warken speziell
cursor.execute("SELECT service_budget FROM datasets WHERE order_id = 'LAU-4880682'")
lisa_result = cursor.fetchone()
if lisa_result:
    print(f"   🔍 Lisa Warken (LAU-4880682): {repr(lisa_result[0])}")
    if lisa_result[0] == "3/3":
        print("   ✅ ServiceBudget korrekt!")
    else:
        print("   ❌ ServiceBudget noch nicht korrekt!")

conn.close()

print()
print("=" * 80)
print("NÄCHSTE SCHRITTE:")
print("=" * 80)
print("1. Backend neu starten")
print("2. Frontend neu laden")
print("3. Prüfen, ob ServiceBudget jetzt korrekt angezeigt wird")
print()




















