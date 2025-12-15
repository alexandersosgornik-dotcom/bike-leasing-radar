"""
Ergänzt Deutsche Dienstrad Bestellungen mit Daten aus der Warenwirtschaftsdatei (wecycle).
Vergleich erfolgt über: Name + Telefonnummer + Straße (robust gegen Rahmennummer-Fehler)
"""
import csv
import re
from io import StringIO
from pathlib import Path
from typing import Dict, List, Optional, Tuple

def normalize_phone(phone: str) -> str:
    """Normalisiert Telefonnummer für Vergleich (nur Ziffern)"""
    if not phone:
        return ""
    # Entferne alles außer Ziffern
    digits = re.sub(r'\D', '', str(phone))
    return digits

def normalize_name(name: str) -> str:
    """Normalisiert Name für Vergleich (lowercase, keine Sonderzeichen)"""
    if not name:
        return ""
    # Entferne Sonderzeichen, lowercase, trim
    normalized = re.sub(r'[^\w\s]', '', str(name).lower().strip())
    # Entferne mehrfache Leerzeichen
    normalized = re.sub(r'\s+', ' ', normalized)
    return normalized.strip()

def normalize_street(street: str) -> str:
    """Normalisiert Straße für Vergleich"""
    if not street:
        return ""
    # Entferne Sonderzeichen, lowercase, trim
    normalized = re.sub(r'[^\w\s]', '', str(street).lower().strip())
    # Entferne mehrfache Leerzeichen
    normalized = re.sub(r'\s+', ' ', normalized)
    return normalized.strip()

def create_match_key(vorname: str, nachname: str, telefon: str = "", strasse: str = "") -> Optional[str]:
    """Erstellt einen Match-Key aus Name + Telefon + Straße"""
    vorname_norm = normalize_name(vorname or "")
    nachname_norm = normalize_name(nachname or "")
    telefon_norm = normalize_phone(telefon or "")
    strasse_norm = normalize_street(strasse or "")
    
    # Mindestens Name muss vorhanden sein
    if not vorname_norm and not nachname_norm:
        return None
    
    name = f"{vorname_norm} {nachname_norm}".strip()
    # Wenn Telefon vorhanden, verwende es für genaueren Match
    if telefon_norm:
        return f"{name}|{telefon_norm}|{strasse_norm}"
    else:
        # Nur Name (weniger zuverlässig, aber besser als nichts)
        return f"{name}|"

def load_warenwirtschaft(file_path: Path) -> Dict[str, Dict]:
    """
    Lädt Warenwirtschaftsdatei (wecycle_umsatz_leasingDD.csv) und erstellt Index
    Returns: Dict mit Match-Key als Key und Daten-Dict als Value
    """
    index = {}
    
    if not file_path.exists():
        print(f"⚠️ Warenwirtschaftsdatei nicht gefunden: {file_path}")
        return index
    
    try:
        # Versuche verschiedene Encodings
        encodings = ['utf-8', 'windows-1252', 'iso-8859-1', 'cp1252']
        file_content = None
        used_encoding = None
        
        for enc in encodings:
            try:
                with open(file_path, 'r', encoding=enc) as f:
                    file_content = f.read()
                    used_encoding = enc
                    break
            except UnicodeDecodeError:
                continue
        
        if not file_content:
            print(f"❌ Konnte Datei nicht mit bekannten Encodings lesen")
            return index
        
        # Parse CSV aus String
        # Entferne sep=; Zeile falls vorhanden
        lines = file_content.split('\n')
        if lines and lines[0].startswith('sep='):
            file_content = '\n'.join(lines[1:])
        
        f = StringIO(file_content)
        # CSV mit Semikolon als Delimiter
        reader = csv.DictReader(f, delimiter=';')
        
        for row in reader:
            # Die Datei hat doppelte Spalten, verwende die zweiten (L-Vorname, L-Name, etc. am Ende)
            # Prüfe beide Versionen - handle None-Werte
            vorname = (row.get('L-Vorname') or '').strip()
            nachname = (row.get('L-Name') or '').strip()
            
            # Telefon: R-Tel. oder L-Tel
            telefon = (row.get('R-Tel.') or '').strip() or (row.get('L-Tel') or '').strip()
            
            # Straße: L-Str (zweimal vorhanden, verwende erste)
            strasse = (row.get('L-Str') or '').strip()
            
            # PLZ und Ort
            plz = (row.get('L-PLZ') or '').strip()
            ort = (row.get('L-Ort') or '').strip()
            
            # E-Mail
            email = (row.get('E-Mail') or '').strip()
            
            # Rahmennummer
            rahmennummer = (row.get('Rahmennummer') or '').strip()
            
            # Erstelle Match-Key
            match_key = create_match_key(vorname, nachname, telefon, strasse)
            
            if match_key:
                # Speichere Daten (überschreibe bei Duplikaten - neueste Daten gewinnen)
                index[match_key] = {
                    'Vorname': vorname,
                    'Nachname': nachname,
                    'Telefon': telefon,
                    'Straße': strasse,
                    'PLZ': plz,
                    'Ort': ort,
                    'Email': email,
                    'Rahmennummer': rahmennummer,
                }
        
        print(f"✅ Warenwirtschaftsdatei geladen: {len(index)} Einträge im Index")
        return index
    
    except Exception as e:
        print(f"❌ Fehler beim Laden der Warenwirtschaftsdatei: {e}")
        return index

def enrich_deutsche_dienstrad_bestellungen(
    bestellungen_file: Path,
    warenwirtschaft_file: Path,
    output_file: Optional[Path] = None
) -> List[Dict]:
    """
    Lädt Deutsche Dienstrad Bestellungen und ergänzt sie mit Daten aus der Warenwirtschaftsdatei.
    
    Returns: Liste von angereicherten Bestellungen
    """
    # Lade Warenwirtschaftsindex
    warenwirtschaft_index = load_warenwirtschaft(warenwirtschaft_file)
    
    if not bestellungen_file.exists():
        print(f"❌ Bestellungsdatei nicht gefunden: {bestellungen_file}")
        return []
    
    enriched_rows = []
    matches_found = 0
    matches_missed = 0
    
    try:
        # Versuche verschiedene Encodings
        encodings = ['utf-8', 'windows-1252', 'iso-8859-1', 'cp1252']
        file_content = None
        used_encoding = None
        
        for enc in encodings:
            try:
                with open(bestellungen_file, 'r', encoding=enc) as f:
                    file_content = f.read()
                    used_encoding = enc
                    break
            except UnicodeDecodeError:
                continue
        
        if not file_content:
            print(f"❌ Konnte Datei nicht mit bekannten Encodings lesen")
            return []
        
        f = StringIO(file_content)
        reader = csv.DictReader(f, delimiter=';')
        
        for row in reader:
            # Lese Deutsche Dienstrad Daten
            dra_nr = row.get('DRA-Nr.', '').strip()
            ang_nr = row.get('ANG-Nr.', '').strip()
            vorname = row.get('Mitarbeiter-Vorname', '').strip()
            nachname = row.get('Mitarbeiter-Nachname', '').strip()
            firma = row.get('Firma', '').strip()
            marke = row.get('Marke', '').strip()
            modell = row.get('Modell', '').strip()
            rahmennummer = row.get('Rahmennummer', '').strip()
            datum = row.get('Datum', '').strip()
            status = row.get('Status', '').strip()
            preis = row.get('Vereinbarter Kaufpreis (netto, inkl. Zubehör)', '').strip()
            
            # Versuche Match über verschiedene Strategien
            matched_data = None
            
            # Strategie 1: Rahmennummer (am zuverlässigsten)
            if rahmennummer:
                for data in warenwirtschaft_index.values():
                    if data.get('Rahmennummer', '').strip() == rahmennummer:
                        matched_data = data
                        matches_found += 1
                        break
            
            # Strategie 2: Name (normalisiert)
            if not matched_data and (vorname or nachname):
                name_normalized = normalize_name(f"{vorname} {nachname}")
                
                # Suche in Index nach passendem Namen
                best_match = None
                best_score = 0
                
                for key, data in warenwirtschaft_index.items():
                    # Extrahiere Name aus Key (vor dem ersten |)
                    key_name = key.split('|')[0] if '|' in key else key
                    
                    # Exakter Match
                    if key_name == name_normalized:
                        matched_data = data
                        matches_found += 1
                        break
                    
                    # Teilweise Übereinstimmung (für ähnliche Namen)
                    if name_normalized in key_name or key_name in name_normalized:
                        # Berechne Ähnlichkeitsscore
                        score = min(len(name_normalized), len(key_name)) / max(len(name_normalized), len(key_name))
                        if score > best_score and score > 0.7:  # Mindestens 70% Übereinstimmung
                            best_score = score
                            best_match = data
                
                # Wenn kein exakter Match, verwende besten Teil-Match
                if not matched_data and best_match:
                    matched_data = best_match
                    matches_found += 1
            
            # Erstelle angereicherte Zeile
            enriched_row = {
                'DRA-Nr.': dra_nr,
                'ANG-Nr.': ang_nr,
                'Status': status,
                'Datum': datum,
                'Mitarbeiter-Vorname': vorname,
                'Mitarbeiter-Nachname': nachname,
                'Firma': firma,
                'Marke': marke,
                'Modell': modell,
                'Rahmennummer': rahmennummer,
                'Preis': preis,
                # Ergänzte Daten aus Warenwirtschaft
                'Telefon': matched_data.get('Telefon', '') if matched_data else '',
                'Email': matched_data.get('Email', '') if matched_data else '',
                'PLZ': matched_data.get('PLZ', '') if matched_data else '',
                'Ort': matched_data.get('Ort', '') if matched_data else '',
                'Straße': matched_data.get('Straße', '') if matched_data else '',
                'Match gefunden': 'Ja' if matched_data else 'Nein',
            }
            
            if not matched_data:
                matches_missed += 1
            
            enriched_rows.append(enriched_row)
        
        print(f"✅ Verarbeitet: {len(enriched_rows)} Bestellungen")
        print(f"   ✓ Matches gefunden: {matches_found}")
        print(f"   ✗ Keine Matches: {matches_missed}")
        
        # Speichere Ergebnis, falls gewünscht
        if output_file:
            with open(output_file, 'w', encoding='utf-8-sig', newline='') as f:
                if enriched_rows:
                    writer = csv.DictWriter(f, fieldnames=enriched_rows[0].keys(), delimiter=';')
                    writer.writeheader()
                    writer.writerows(enriched_rows)
            print(f"✅ Ergebnis gespeichert: {output_file}")
        
        return enriched_rows
    
    except Exception as e:
        print(f"❌ Fehler beim Verarbeiten der Bestellungen: {e}")
        import traceback
        traceback.print_exc()
        return []

if __name__ == "__main__":
    # Pfade
    base_path = Path(__file__).parent.parent / "Import"
    bestellungen_file = base_path / "DeutscheDienstrad_Bestellungen.csv"
    warenwirtschaft_file = base_path / "wecycle_umsatz_leasingDD.csv"
    output_file = base_path / "DeutscheDienstrad_Bestellungen_enriched.csv"
    
    # Führe Anreicherung durch
    enriched = enrich_deutsche_dienstrad_bestellungen(
        bestellungen_file,
        warenwirtschaft_file,
        output_file
    )
    
    print(f"\n✅ Fertig! {len(enriched)} Bestellungen verarbeitet.")

