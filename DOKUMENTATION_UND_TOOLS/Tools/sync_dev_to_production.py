#!/usr/bin/env python3
"""
Intelligentes Sync-Skript: DEV → Produktion
- Erkennt automatisch geänderte Dateien
- Erhöht Versionsnummer automatisch
- Aktualisiert Version in allen relevanten Dateien
"""
import os
import shutil
import re
from pathlib import Path
from datetime import datetime

ROOT = Path(__file__).parent
DEV_DIR = ROOT.parent / "bike-leasing-windows-DEV"

def read_version():
    """Liest die aktuelle Version aus VERSION.txt"""
    version_file = ROOT / "VERSION.txt"
    if version_file.exists():
        return version_file.read_text(encoding='utf-8').strip()
    return "1.0.0"

def write_version(version, target_dir):
    """Schreibt Version in VERSION.txt"""
    version_file = target_dir / "VERSION.txt"
    version_file.write_text(f"{version}\n", encoding='utf-8')

def increment_version(version):
    """Erhöht die Versionsnummer (Minor-Version)"""
    parts = version.split('.')
    if len(parts) == 3:
        major, minor, patch = parts
        new_minor = int(minor) + 1
        return f"{major}.{new_minor}.0"
    return "1.0.0"

def get_changed_files():
    """Findet alle geänderten Dateien zwischen DEV und Produktion"""
    changed_files = []
    
    # Dateien die synchronisiert werden sollen
    sync_patterns = [
        "backend/**/*.py",
        "backend/**/*.md",
        "backend/**/*.txt",
        "frontend/src/**/*.jsx",
        "frontend/src/**/*.js",
        "frontend/src/**/*.css",
        "frontend/public/version.json",
        "*.bat",
        "*.md",
        "*.txt",
    ]
    
    skip_dirs = ['__pycache__', 'node_modules', '.git', 'venv', 'dist', 'build', '.env']
    skip_files = ['.env', '*.db', '*.log', '*.bak']
    
    for pattern in sync_patterns:
        for dev_file in DEV_DIR.glob(pattern):
            # Überspringe bestimmte Verzeichnisse
            if any(skip in str(dev_file) for skip in skip_dirs):
                continue
            
            # Überspringe bestimmte Dateien
            if any(dev_file.match(skip) for skip in skip_files):
                continue
            
            rel_path = dev_file.relative_to(DEV_DIR)
            
            # Überspringe Root-Level-Dateien, die nicht synchronisiert werden sollen
            if rel_path.parts[0] in ['venv', 'node_modules', '.git']:
                continue
            
            prod_file = ROOT / rel_path
            
            # Prüfe ob Datei geändert wurde
            if not prod_file.exists():
                changed_files.append(rel_path)
            elif dev_file.stat().st_mtime > prod_file.stat().st_mtime:
                changed_files.append(rel_path)
    
    return changed_files

def sync_file(rel_path):
    """Kopiert eine Datei von DEV nach Produktion"""
    dev_file = DEV_DIR / rel_path
    prod_file = ROOT / rel_path
    
    # Erstelle Verzeichnis falls nötig
    prod_file.parent.mkdir(parents=True, exist_ok=True)
    
    # Kopiere Datei
    shutil.copy2(dev_file, prod_file)
    return True

def update_version_in_files(version):
    """Aktualisiert Versionsnummer in verschiedenen Dateien"""
    
    # Backend main.py
    main_py = ROOT / "backend" / "main.py"
    if main_py.exists():
        content = main_py.read_text(encoding='utf-8')
        content = re.sub(r'version="[^"]*"', f'version="{version}"', content)
        main_py.write_text(content, encoding='utf-8')
        print(f"  ✓ backend/main.py")
    
    # Frontend package.json
    package_json = ROOT / "frontend" / "package.json"
    if package_json.exists():
        content = package_json.read_text(encoding='utf-8')
        content = re.sub(r'"version":\s*"[^"]*"', f'"version": "{version}"', content)
        package_json.write_text(content, encoding='utf-8')
        print(f"  ✓ frontend/package.json")
    
    # Frontend version.json (für Anzeige)
    version_json = ROOT / "frontend" / "public" / "version.json"
    version_json.parent.mkdir(parents=True, exist_ok=True)
    import json
    version_json.write_text(json.dumps({"version": version}, indent=2) + "\n", encoding='utf-8')
    print(f"  ✓ frontend/public/version.json")
    
    # Auch in DEV aktualisieren
    dev_version_json = DEV_DIR / "frontend" / "public" / "version.json"
    dev_version_json.parent.mkdir(parents=True, exist_ok=True)
    dev_version_json.write_text(json.dumps({"version": version}, indent=2) + "\n", encoding='utf-8')

def main():
    print("=" * 60)
    print("Intelligentes Sync: DEV → Produktion")
    print("=" * 60)
    print()
    
    if not DEV_DIR.exists():
        print(f"FEHLER: DEV-Ordner nicht gefunden: {DEV_DIR}")
        print("Bitte führen Sie zuerst SETUP_DEV_ENVIRONMENT.bat aus.")
        input("Drücken Sie Enter zum Beenden...")
        return
    
    # Lese aktuelle Version
    current_version = read_version()
    new_version = increment_version(current_version)
    
    print(f"Aktuelle Version: {current_version}")
    print(f"Neue Version: {new_version}")
    print()
    print("WARNUNG: Dies wird Änderungen aus DEV in Produktion kopieren!")
    print(f"         Versionsnummer wird erhöht: {current_version} → {new_version}")
    print()
    input("Drücken Sie Enter zum Fortfahren (STRG+C zum Abbrechen)...")
    print()
    
    # Finde geänderte Dateien
    print("[1/4] Erkenne geänderte Dateien...")
    changed_files = get_changed_files()
    
    if not changed_files:
        print("✓ Keine Änderungen gefunden. Nichts zu synchronisieren.")
        input("Drücken Sie Enter zum Beenden...")
        return
    
    print(f"Gefunden: {len(changed_files)} geänderte Dateien")
    print()
    for f in sorted(changed_files)[:10]:  # Zeige erste 10
        print(f"  - {f}")
    if len(changed_files) > 10:
        print(f"  ... und {len(changed_files) - 10} weitere")
    print()
    
    # Kopiere Dateien
    print("[2/4] Kopiere geänderte Dateien...")
    for rel_path in changed_files:
        try:
            sync_file(rel_path)
            print(f"  ✓ {rel_path}")
        except Exception as e:
            print(f"  ✗ Fehler bei {rel_path}: {e}")
    print()
    
    # Aktualisiere Version
    print("[3/4] Aktualisiere Versionsnummer...")
    write_version(new_version, ROOT)
    write_version(new_version, DEV_DIR)
    update_version_in_files(new_version)
    print(f"  ✓ Version aktualisiert: {current_version} → {new_version}")
    print()
    
    # Zusammenfassung
    print("=" * 60)
    print("Synchronisation abgeschlossen!")
    print("=" * 60)
    print()
    print(f"Synchronisiert: {len(changed_files)} Dateien")
    print(f"Neue Version: {new_version}")
    print()
    print("WICHTIG:")
    print("  - Starten Sie die Produktions-Server neu")
    print("  - Testen Sie die Änderungen in der Produktion")
    print("  - Die neue Version wird im Login-Bildschirm angezeigt")
    print()
    input("Drücken Sie Enter zum Beenden...")

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\nAbgebrochen.")
    except Exception as e:
        print(f"\nFEHLER: {e}")
        import traceback
        traceback.print_exc()
        input("\nDrücken Sie Enter zum Beenden...")

