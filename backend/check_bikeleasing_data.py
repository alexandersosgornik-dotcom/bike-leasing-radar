"""
Debug-Skript: Prüft, welche Bikeleasing-Daten im Backend vorhanden sind
"""
import os
import sys
from pathlib import Path

# Füge das Backend-Verzeichnis zum Python-Pfad hinzu
sys.path.insert(0, str(Path(__file__).parent))

from database import SessionLocal
from models import Dataset

def check_bikeleasing_data():
    db = SessionLocal()
    try:
        # Hole alle Datensätze
        all_datasets = db.query(Dataset).all()
        
        print("=" * 80)
        print(f"Gesamt-Datensätze im Backend: {len(all_datasets)}")
        print("=" * 80)
        print()
        
        # Zähle nach Anbieter
        anbieter_counts = {}
        for dataset in all_datasets:
            anbieter = dataset.anbieter or "Unbekannt"
            anbieter_counts[anbieter] = anbieter_counts.get(anbieter, 0) + 1
        
        print("📊 Anbieter-Verteilung:")
        for anbieter, count in sorted(anbieter_counts.items()):
            print(f"   {anbieter}: {count}")
        print()
        
        # Prüfe speziell auf Bikeleasing/Businessbike
        bikeleasing_datasets = []
        for dataset in all_datasets:
            anbieter = (dataset.anbieter or "").lower()
            if ("bikeleasing" in anbieter or 
                "businessbike" in anbieter or 
                dataset.anbieter == "Bikeleasing Service" or
                dataset.anbieter == "Businessbike"):
                bikeleasing_datasets.append(dataset)
        
        print("=" * 80)
        print(f"BIKELEASING/BUSINESSBIKE-DATENSÄTZE: {len(bikeleasing_datasets)}")
        print("=" * 80)
        print()
        
        if len(bikeleasing_datasets) == 0:
            print("❌ KEINE Bikeleasing-Daten gefunden!")
            print()
            print("Mögliche Ursachen:")
            print("1. Auto-Import wurde noch nicht ausgeführt")
            print("2. Import schlug fehl (siehe Browser-Konsole)")
            print("3. Daten wurden mit anderem Anbieter-Namen gespeichert")
            print()
            print("Verfügbare Anbieter im Backend:")
            for anbieter, count in sorted(anbieter_counts.items()):
                print(f"   - {anbieter}: {count} Datensätze")
        else:
            print(f"✅ {len(bikeleasing_datasets)} Bikeleasing-Daten gefunden!")
            print()
            print("Erste 5 Bikeleasing-Datensätze:")
            for i, dataset in enumerate(bikeleasing_datasets[:5], 1):
                print(f"\n{i}. ID: {dataset.id}")
                print(f"   OrderID: {dataset.order_id}")
                print(f"   Kunde: {dataset.kunde}")
                print(f"   Anbieter: {dataset.anbieter}")
                print(f"   Start: {dataset.start}")
                print(f"   Ende: {dataset.ende}")
        
        print()
        print("=" * 80)
        
    finally:
        db.close()

if __name__ == "__main__":
    check_bikeleasing_data()
