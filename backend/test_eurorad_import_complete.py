"""
Vollständiger Test des Eurorad-Imports - simuliert den Frontend-Import
"""
import sys
from pathlib import Path
import openpyxl
from datetime import datetime

sys.path.insert(0, str(Path(__file__).parent))

from database import SessionLocal
from models import Dataset

def test_eurorad_import_complete():
    file_path = Path(__file__).parent.parent / "frontend" / "public" / "Eurorad.xlsx"
    
    if not file_path.exists():
        print(f"❌ Datei nicht gefunden: {file_path}")
        return
    
    print("=" * 80)
    print("EURORAD IMPORT - VOLLSTÄNDIGER TEST")
    print("=" * 80)
    print()
    
    try:
        workbook = openpyxl.load_workbook(file_path, data_only=True)
        sheet = workbook.active
        
        # Header
        header_row = []
        for col in range(1, sheet.max_column + 1):
            cell_value = sheet.cell(row=1, column=col).value
            header_row.append(cell_value)
        
        # Definiere Spalten-Indizes (Excel-Spalten sind 1-basiert, Arrays 0-basiert)
        # Spalte 24 = Index 23 (Antragsnummer)
        # Spalte 2 = Index 1 (Vorname)
        # Spalte 3 = Index 2 (Nachname)
        # Spalte 34 = Index 33 (Telefon)
        # Spalte 35 = Index 34 (Mobiltelefon)
        # Spalte 14 = Index 13 (Fahrradmodell)
        # Spalte 13 = Index 12 (Hersteller)
        # Spalte 31 = Index 30 (Postleitzahl)
        # Spalte 32 = Index 31 (Stadt)
        # Spalte 20 = Index 19 (Kunde Firmenname)
        # Spalte 39 = Index 38 (Monatl. Leasingrate)
        # Spalte 7 = Index 6 (Leasingbeginn)
        # Spalte 8 = Index 7 (Leasingende)
        # Spalte 5 = Index 4 (Rahmennummer)
        
        parsed_data = []
        errors = []
        
        print("📊 Verarbeite Datenzeilen...")
        print()
        
        for row_idx in range(2, sheet.max_row + 1):
            row_data = {}
            
            # Antragsnummer (Spalte 24 = Index 23)
            antragsnummer = sheet.cell(row=row_idx, column=24).value
            if antragsnummer:
                row_data['OrderID'] = str(antragsnummer).strip()
            else:
                # Fallback auf Rahmennummer
                rahmennummer = sheet.cell(row=row_idx, column=5).value
                if rahmennummer:
                    clean_rahmen = str(rahmennummer).strip().replace('#', '')
                    row_data['OrderID'] = f"EUR-{clean_rahmen}"
                else:
                    row_data['OrderID'] = f"EUR-ROW-{row_idx}"
            
            # Vorname (Spalte 2 = Index 1)
            vorname = sheet.cell(row=row_idx, column=2).value
            row_data['Vorname'] = str(vorname).strip() if vorname else ""
            
            # Nachname (Spalte 3 = Index 2)
            nachname = sheet.cell(row=row_idx, column=3).value
            row_data['Nachname'] = str(nachname).strip() if nachname else ""
            
            # Kunde
            if row_data['Vorname'] or row_data['Nachname']:
                row_data['Kunde'] = f"{row_data['Vorname']} {row_data['Nachname']}".strip()
            else:
                row_data['Kunde'] = ""
            
            # Telefon (Spalte 34 = Index 33)
            telefon = sheet.cell(row=row_idx, column=34).value
            telefon_str = str(telefon).strip() if telefon else ""
            
            # Mobiltelefon (Spalte 35 = Index 34) als Fallback
            mobiltelefon = sheet.cell(row=row_idx, column=35).value
            mobiltelefon_str = str(mobiltelefon).strip() if mobiltelefon else ""
            
            # Verwende Telefon, falls leer dann Mobiltelefon
            if telefon_str and telefon_str != "None" and len(telefon_str) >= 8:
                row_data['Telefon'] = telefon_str
            elif mobiltelefon_str and mobiltelefon_str != "None" and len(mobiltelefon_str) >= 8:
                row_data['Telefon'] = mobiltelefon_str
            else:
                row_data['Telefon'] = ""
            
            # Fahrradmodell (Spalte 14 = Index 13)
            fahrradmodell = sheet.cell(row=row_idx, column=14).value
            row_data['Produkt'] = str(fahrradmodell).strip() if fahrradmodell else ""
            
            # Hersteller (Spalte 13 = Index 12)
            hersteller = sheet.cell(row=row_idx, column=13).value
            row_data['Marke'] = str(hersteller).strip() if hersteller else ""
            
            # Fahrradtyp (Spalte 11 = Index 10)
            fahrradtyp = sheet.cell(row=row_idx, column=11).value
            row_data['Fahrradtyp'] = str(fahrradtyp).strip() if fahrradtyp else ""
            
            # Postleitzahl (Spalte 31 = Index 30)
            plz = sheet.cell(row=row_idx, column=31).value
            row_data['PLZ'] = str(plz).strip().replace('.0', '') if plz else ""
            
            # Stadt (Spalte 32 = Index 31)
            stadt = sheet.cell(row=row_idx, column=32).value
            row_data['Ort'] = str(stadt).strip() if stadt else ""
            
            # Kunde Firmenname (Spalte 20 = Index 19)
            firma = sheet.cell(row=row_idx, column=20).value
            row_data['Unternehmen'] = str(firma).strip() if firma else ""
            
            # Leasingrate (Spalte 39 = Index 38)
            leasingrate = sheet.cell(row=row_idx, column=39).value
            try:
                row_data['Leasingrate'] = float(leasingrate) if leasingrate else 0
            except:
                row_data['Leasingrate'] = 0
            
            # Leasingbeginn (Spalte 7 = Index 6)
            leasingbeginn = sheet.cell(row=row_idx, column=7).value
            if leasingbeginn:
                if isinstance(leasingbeginn, datetime):
                    row_data['Start'] = leasingbeginn.strftime('%Y-%m-%d')
                else:
                    row_data['Start'] = str(leasingbeginn).split()[0] if ' ' in str(leasingbeginn) else str(leasingbeginn)
            else:
                row_data['Start'] = ""
            
            # Leasingende (Spalte 8 = Index 7)
            leasingende = sheet.cell(row=row_idx, column=8).value
            if leasingende:
                if isinstance(leasingende, datetime):
                    row_data['Ende'] = leasingende.strftime('%Y-%m-%d')
                else:
                    row_data['Ende'] = str(leasingende).split()[0] if ' ' in str(leasingende) else str(leasingende)
            else:
                row_data['Ende'] = ""
            
            # Rahmennummer (Spalte 5 = Index 4)
            rahmennummer = sheet.cell(row=row_idx, column=5).value
            row_data['Rahmennummer'] = str(rahmennummer).strip().replace('#', '') if rahmennummer else ""
            
            # Email (Spalte 15 = Index 14)
            email = sheet.cell(row=row_idx, column=15).value
            row_data['Email'] = str(email).strip() if email else ""
            
            # Anbieter
            row_data['Anbieter'] = "Eurorad"
            
            # Status
            row_data['Status'] = "Nicht kontaktiert"
            
            parsed_data.append(row_data)
            
            # Debug für Christoph Schröteler
            if "christoph" in row_data['Vorname'].lower() and "schröteler" in row_data['Nachname'].lower():
                print(f"⭐ CHRISTOPH SCHRÖTELER GEFUNDEN (Zeile {row_idx}):")
                print(f"   OrderID: {row_data['OrderID']}")
                print(f"   Telefon: '{row_data['Telefon']}'")
                print(f"   Produkt: '{row_data['Produkt']}'")
                print(f"   Marke: '{row_data['Marke']}'")
                print(f"   PLZ: '{row_data['PLZ']}'")
                print(f"   Ort: '{row_data['Ort']}'")
                print()
        
        print(f"✅ {len(parsed_data)} Verträge geparst")
        print()
        
        # Zeige erste 5 Verträge
        print("📊 ERSTE 5 VERTRÄGE:")
        print("-" * 80)
        for i, data in enumerate(parsed_data[:5], 1):
            print(f"{i}. {data['OrderID']} - {data['Kunde']}")
            print(f"   Telefon: '{data['Telefon']}'")
            print(f"   Produkt: '{data['Produkt']}'")
            print(f"   Marke: '{data['Marke']}'")
            print()
        
        # Prüfe Christoph Schröteler
        christoph = [d for d in parsed_data if "christoph" in d.get('Vorname', '').lower() and "schröteler" in d.get('Nachname', '').lower()]
        if christoph:
            print("✅ CHRISTOPH SCHRÖTELER GEFUNDEN:")
            c = christoph[0]
            print(f"   OrderID: {c['OrderID']}")
            print(f"   Telefon: '{c['Telefon']}'")
            print(f"   Produkt: '{c['Produkt']}'")
            print(f"   Marke: '{c['Marke']}'")
            print()
        else:
            print("❌ CHRISTOPH SCHRÖTELER NICHT GEFUNDEN!")
            print()
        
        # Prüfe wie viele Telefonnummern vorhanden sind
        with_telefon = [d for d in parsed_data if d.get('Telefon')]
        print(f"📞 Verträge mit Telefonnummer: {len(with_telefon)} von {len(parsed_data)}")
        
        # Prüfe wie viele Produkte vorhanden sind
        with_produkt = [d for d in parsed_data if d.get('Produkt')]
        print(f"🚲 Verträge mit Produkt: {len(with_produkt)} von {len(parsed_data)}")
        
        # Zeige Verträge ohne Telefon (erste 10)
        without_telefon = [d for d in parsed_data if not d.get('Telefon')]
        if without_telefon:
            print(f"\n⚠️ Verträge OHNE Telefonnummer (erste 10):")
            for d in without_telefon[:10]:
                print(f"   {d['OrderID']} - {d['Kunde']}")
        
        # Zeige Verträge ohne Produkt (erste 10)
        without_produkt = [d for d in parsed_data if not d.get('Produkt')]
        if without_produkt:
            print(f"\n⚠️ Verträge OHNE Produkt (erste 10):")
            for d in without_produkt[:10]:
                print(f"   {d['OrderID']} - {d['Kunde']}")
        
        print()
        print("=" * 80)
        print("TEST ABGESCHLOSSEN")
        print("=" * 80)
        
    except Exception as e:
        print(f"❌ Fehler: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    test_eurorad_import_complete()

