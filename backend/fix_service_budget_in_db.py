"""
Skript zum Reparieren der ServiceBudget-Werte in der Datenbank
Setzt alle "0.0" Werte auf null (Kein Service-Paket)
"""

import sqlite3
from pathlib import Path

db_path = Path(__file__).parent / "sql_app.db"

if not db_path.exists():
    print(f"❌ Datenbank nicht gefunden: {db_path}")
    exit(1)

print("=" * 80)
print("REPARATUR: ServiceBudget in Datenbank")
print("=" * 80)
print()

conn = sqlite3.connect(str(db_path))
cursor = conn.cursor()

# Prüfe, wie viele Datensätze "0.0" haben
cursor.execute("SELECT COUNT(*) FROM datasets WHERE service_budget = '0.0'")
count_old = cursor.fetchone()[0]

print(f"📊 Gefunden {count_old} Datensätze mit service_budget = '0.0'")
print()

if count_old == 0:
    print("✅ Keine Datensätze mit '0.0' gefunden. Nichts zu reparieren.")
    conn.close()
    exit(0)

# Automatische Reparatur (keine Bestätigung nötig)
print(f"🔄 Setze alle '0.0' Werte auf NULL (Kein Service-Paket)...")

print()
print("🔄 Setze alle '0.0' Werte auf NULL (Kein Service-Paket)...")

# Setze alle "0.0" auf NULL
cursor.execute("UPDATE datasets SET service_budget = NULL WHERE service_budget = '0.0'")
conn.commit()

affected = cursor.rowcount
print(f"✅ {affected} Datensätze aktualisiert")
print()

# Prüfe Ergebnis
cursor.execute("SELECT COUNT(*) FROM datasets WHERE service_budget = '0.0'")
count_after = cursor.fetchone()[0]

if count_after == 0:
    print("✅ Alle '0.0' Werte wurden erfolgreich auf NULL gesetzt")
else:
    print(f"⚠️ {count_after} Datensätze haben immer noch '0.0'")

conn.close()

print()
print("=" * 80)
print("NÄCHSTE SCHRITTE:")
print("=" * 80)
print("1. Starten Sie das Backend neu")
print("2. Führen Sie einen erneuten Import durch")
print("3. Die ServiceBudget-Werte sollten dann korrekt aus der Excel-Datei übernommen werden")
print()

