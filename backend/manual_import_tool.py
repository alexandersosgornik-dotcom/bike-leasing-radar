"""
Tool: Manueller Import von JobRad-Daten
Startet den Import manuell über die API, ohne automatisch beim Login zu laufen.

Verwendung:
    python manual_import_tool.py
"""

import os
import sys
from pathlib import Path
import requests
import json

try:
    import openpyxl
except ImportError:
    print("❌ openpyxl nicht installiert. Installieren Sie es mit: pip install openpyxl")
    sys.exit(1)

# Konfiguration
API_BASE_URL = "http://localhost:8000"
EXCEL_PATH = Path(__file__).parent.parent / "frontend" / "public" / "merged_jobrad.xlsx"

def normalize_service_budget(raw_value):
    """Normalisiert ServiceBudget-Werte wie im Frontend"""
    if raw_value is None or raw_value == "":
        return None
    
    value_str = str(raw_value).strip()
    if not value_str or value_str == "":
        return None
    
    # Format "X/Y" (z.B. "3/3", "2/3")
    if "/" in value_str:
        return value_str
    
    # Numerische Werte >= 300 → Full Service Budget
    try:
        numeric_value = float(value_str.replace(",", ".").replace("€", "").strip())
        if numeric_value >= 300:
            return f"{int(numeric_value)} €"
    except ValueError:
        pass
    
    return value_str

def login(employee_id, password=None):
    """Login und Token holen"""
    url = f"{API_BASE_URL}/auth/login-simple"
    data = {"employee_id": employee_id}
    
    try:
        response = requests.post(url, json=data)
        if response.status_code == 200:
            token_data = response.json()
            return token_data.get("access_token")
        else:
            print(f"❌ Login fehlgeschlagen: {response.status_code}")
            print(f"   Antwort: {response.text}")
            return None
    except Exception as e:
        print(f"❌ Fehler beim Login: {e}")
        return None

def get_existing_datasets(token):
    """Hole alle existierenden Datensätze"""
    url = f"{API_BASE_URL}/data/"
    headers = {"Authorization": f"Bearer {token}"}
    
    try:
        response = requests.get(url, headers=headers)
        if response.status_code == 200:
            return response.json()
        else:
            print(f"⚠️ Konnte Datensätze nicht laden: {response.status_code}")
            return []
    except Exception as e:
        print(f"⚠️ Fehler beim Laden der Datensätze: {e}")
        return []

def lock_dataset(token, dataset_id):
    """Sperre einen Datensatz"""
    url = f"{API_BASE_URL}/data/{dataset_id}/lock"
    headers = {"Authorization": f"Bearer {token}"}
    
    try:
        response = requests.post(url, headers=headers)
        return response.status_code == 200
    except Exception:
        return False

def unlock_dataset(token, dataset_id):
    """Entsperre einen Datensatz"""
    url = f"{API_BASE_URL}/data/{dataset_id}/unlock"
    headers = {"Authorization": f"Bearer {token}"}
    
    try:
        requests.post(url, headers=headers)
    except Exception:
        pass

def update_dataset(token, dataset_id, payload):
    """Aktualisiere einen Datensatz"""
    url = f"{API_BASE_URL}/data/{dataset_id}"
    headers = {"Authorization": f"Bearer {token}"}
    
    try:
        response = requests.put(url, json=payload, headers=headers)
        return response.status_code == 200
    except Exception as e:
        print(f"   ⚠️ Update-Fehler: {e}")
        return False

def create_dataset(token, payload):
    """Erstelle einen neuen Datensatz"""
    url = f"{API_BASE_URL}/data/"
    headers = {"Authorization": f"Bearer {token}"}
    
    try:
        response = requests.post(url, json=payload, headers=headers)
        if response.status_code == 201:
            return response.json()
        elif response.status_code == 409:
            # Dataset existiert bereits - extrahiere ID aus Fehlermeldung
            error_detail = response.json().get("detail", "")
            import re
            id_match = re.search(r'ID:\s*(\d+)', error_detail)
            if id_match:
                return {"id": int(id_match.group(1)), "exists": True}
        return None
    except Exception as e:
        print(f"   ⚠️ Create-Fehler: {e}")
        return None

def read_excel():
    """Lese Excel-Datei und konvertiere zu Datasets"""
    if not EXCEL_PATH.exists():
        print(f"❌ Excel-Datei nicht gefunden: {EXCEL_PATH}")
        return []
    
    workbook = openpyxl.load_workbook(EXCEL_PATH, data_only=True)
    sheet = workbook.active
    
    datasets = []
    
    # Finde Spalten-Indizes (basierend auf Header-Zeile 1)
    header_row = [cell.value for cell in sheet[1]]
    
    def find_column_index(search_terms):
        for i, header in enumerate(header_row):
            if header:
                header_lower = str(header).lower()
                for term in search_terms:
                    if term.lower() in header_lower:
                        return i
        return -1
    
    col_indices = {
        "order_id": find_column_index(["auftrag", "order", "orderid"]),
        "kunde": find_column_index(["vor- und nachname", "vor und nachname", "kunde", "name"]),
        "produkt": find_column_index(["modell", "produkt", "model"]),
        "start": find_column_index(["datum genehmigung", "genehmigung", "start", "beginn"]),
        "ende": find_column_index(["datum leasingende", "leasingende", "leasing ende", "ende"]),
        "rahmennummer": find_column_index(["rahmennummer", "rahmen", "rahmen-nr"]),
        "service_budget": find_column_index([
            "anzahl offene services", "offenes budget", "service budget",
            "service-budget", "service_budget", "anzahl offene services / offenes budget"
        ]),
        "email": find_column_index(["e-mail", "email", "mail"]),
        "telefon": find_column_index(["telefon", "tel", "phone"]),
        "ort": find_column_index(["ort", "stadt", "wohnort"]),
        "plz": find_column_index(["plz", "postleitzahl", "postleitz"]),
        "unternehmen": find_column_index(["unternehmen", "firma", "company"]),
        "marke": find_column_index(["marke", "brand"]),
        "fahrradtyp": find_column_index(["fahrradtyp", "typ", "bike type"]),
    }
    
    # Fallback: Direkte Index-Zuordnung wenn Header-Suche fehlschlägt
    if col_indices["order_id"] == -1:
        col_indices["order_id"] = 0
        col_indices["kunde"] = 4
        col_indices["service_budget"] = 24  # Spalte Y
        col_indices["rahmennummer"] = 11
    
    print(f"📊 Gefundene Spalten-Indizes: {col_indices}")
    
    # Lese Datenzeilen (ab Zeile 2)
    for row_num in range(2, sheet.max_row + 1):
        row = [cell.value for cell in sheet[row_num]]
        
        if not row or not row[col_indices.get("order_id", 0)]:
            continue
        
        order_id = str(row[col_indices["order_id"]]).strip()
        if not order_id:
            continue
        
        # Erstelle Dataset
        dataset = {
            "order_id": order_id,
            "anbieter": "JobRad",
            "kunde": str(row[col_indices["kunde"]]).strip() if col_indices["kunde"] >= 0 and row[col_indices["kunde"]] else None,
            "produkt": str(row[col_indices["produkt"]]).strip() if col_indices["produkt"] >= 0 and row[col_indices["produkt"]] else None,
            "start": str(row[col_indices["start"]]).strip() if col_indices["start"] >= 0 and row[col_indices["start"]] else None,
            "ende": str(row[col_indices["ende"]]).strip() if col_indices["ende"] >= 0 and row[col_indices["ende"]] else None,
            "email": str(row[col_indices["email"]]).strip() if col_indices["email"] >= 0 and row[col_indices["email"]] else None,
            "telefon": str(row[col_indices["telefon"]]).strip() if col_indices["telefon"] >= 0 and row[col_indices["telefon"]] else None,
            "ort": str(row[col_indices["ort"]]).strip() if col_indices["ort"] >= 0 and row[col_indices["ort"]] else None,
            "plz": str(row[col_indices["plz"]]).strip() if col_indices["plz"] >= 0 and row[col_indices["plz"]] else None,
            "unternehmen": str(row[col_indices["unternehmen"]]).strip() if col_indices["unternehmen"] >= 0 and row[col_indices["unternehmen"]] else None,
            "marke": str(row[col_indices["marke"]]).strip() if col_indices["marke"] >= 0 and row[col_indices["marke"]] else None,
            "fahrradtyp": str(row[col_indices["fahrradtyp"]]).strip() if col_indices["fahrradtyp"] >= 0 and row[col_indices["fahrradtyp"]] else None,
        }
        
        # Rahmennummer (wichtig: None statt leerer String)
        if col_indices["rahmennummer"] >= 0 and row[col_indices["rahmennummer"]]:
            rahmennr = str(row[col_indices["rahmennummer"]]).strip()
            dataset["rahmennummer"] = rahmennr if rahmennr and rahmennr != "#" else None
        else:
            dataset["rahmennummer"] = None
        
        # ServiceBudget (WICHTIG für JobRad!)
        if col_indices["service_budget"] >= 0 and row[col_indices["service_budget"]]:
            raw_value = row[col_indices["service_budget"]]
            dataset["service_budget"] = normalize_service_budget(raw_value)
        else:
            dataset["service_budget"] = None
        
        datasets.append(dataset)
    
    return datasets

def main():
    print("=" * 80)
    print("MANUELLER IMPORT-TOOL FÜR JOBRAD")
    print("=" * 80)
    print()
    
    # 1. Login
    print("🔐 Login erforderlich...")
    employee_id = input("Mitarbeiter-ID eingeben: ").strip()
    if not employee_id:
        print("❌ Keine Mitarbeiter-ID eingegeben")
        return
    
    token = login(employee_id)
    if not token:
        print("❌ Login fehlgeschlagen")
        return
    
    print("✅ Login erfolgreich")
    print()
    
    # 2. Lade Excel
    print("📥 Lade Excel-Datei...")
    datasets = read_excel()
    if not datasets:
        print("❌ Keine Daten gefunden")
        return
    
    print(f"✅ {len(datasets)} Datensätze aus Excel geladen")
    print()
    
    # 3. Hole existierende Datensätze
    print("📊 Lade existierende Datensätze vom Backend...")
    existing_datasets = get_existing_datasets(token)
    existing_map = {}
    for ds in existing_datasets:
        if ds.get("order_id"):
            existing_map[ds["order_id"]] = ds
        if ds.get("rahmennummer"):
            existing_map[f"rahmen:{ds['rahmennummer']}"] = ds
    
    print(f"✅ {len(existing_datasets)} existierende Datensätze gefunden")
    print()
    
    # 4. Importiere/Update Datensätze
    print("🔄 Starte Import/Update...")
    created = 0
    updated = 0
    skipped = 0
    errors = 0
    
    for i, dataset in enumerate(datasets):
        order_id = dataset["order_id"]
        
        # Zeige Fortschritt
        if (i + 1) % 50 == 0 or i == 0:
            print(f"   Verarbeite {i + 1}/{len(datasets)}: {order_id}")
        
        # Suche existierenden Datensatz
        existing = existing_map.get(order_id)
        if not existing and dataset.get("rahmennummer"):
            existing = existing_map.get(f"rahmen:{dataset['rahmennummer']}")
        
        if existing:
            # Update existierender Datensatz
            dataset_id = existing["id"]
            
            # Lock Dataset
            if not lock_dataset(token, dataset_id):
                skipped += 1
                continue
            
            try:
                # Update nur service_budget für JobRad (wichtig!)
                update_payload = {
                    "service_budget": dataset.get("service_budget")
                }
                
                # Optional: Update auch andere Felder wenn gewünscht
                # update_payload.update({
                #     "kunde": dataset.get("kunde"),
                #     "email": dataset.get("email"),
                #     "telefon": dataset.get("telefon"),
                #     # etc.
                # })
                
                if update_dataset(token, dataset_id, update_payload):
                    updated += 1
                else:
                    errors += 1
            finally:
                unlock_dataset(token, dataset_id)
        else:
            # Erstelle neuen Datensatz
            result = create_dataset(token, dataset)
            if result:
                if result.get("exists"):
                    # Existiert bereits, versuche Update
                    dataset_id = result["id"]
                    if lock_dataset(token, dataset_id):
                        try:
                            update_payload = {"service_budget": dataset.get("service_budget")}
                            if update_dataset(token, dataset_id, update_payload):
                                updated += 1
                        finally:
                            unlock_dataset(token, dataset_id)
                    else:
                        skipped += 1
                else:
                    created += 1
                    # Füge zu Map hinzu für weitere Vergleiche
                    existing_map[order_id] = result
            else:
                errors += 1
    
    print()
    print("=" * 80)
    print("ZUSAMMENFASSUNG:")
    print("=" * 80)
    print(f"   ✅ Erstellt: {created}")
    print(f"   🔄 Aktualisiert: {updated}")
    print(f"   ⏭️  Übersprungen: {skipped}")
    print(f"   ❌ Fehler: {errors}")
    print(f"   📊 Gesamt verarbeitet: {created + updated + skipped + errors}")
    print()

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n⚠️ Import abgebrochen")
    except Exception as e:
        print(f"\n\n❌ Unerwarteter Fehler: {e}")
        import traceback
        traceback.print_exc()

