#!/usr/bin/env python3
"""
Script zum Setzen des Admin-Status für den Benutzer "admin".
"""
import sys
import os

# Füge das Backend-Verzeichnis zum Python-Pfad hinzu
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from database import SessionLocal
from auth import get_user_by_employee_id

def fix_admin():
    """Setzt den Admin-Status für den Benutzer 'admin'."""
    db = SessionLocal()
    try:
        admin_user = get_user_by_employee_id(db, employee_id="admin")
        if not admin_user:
            print("[FEHLER] Benutzer 'admin' nicht gefunden!")
            print("   Bitte loggen Sie sich zuerst mit 'admin' ein, um den Benutzer zu erstellen.")
            return False
        
        if admin_user.is_admin:
            print("[OK] Benutzer 'admin' hat bereits Admin-Rechte.")
            return True
        
        admin_user.is_admin = True
        admin_user.is_active = True
        db.commit()
        db.refresh(admin_user)
        
        print("[OK] Admin-Status erfolgreich gesetzt!")
        print(f"   Employee ID: {admin_user.employee_id}")
        print(f"   is_admin: {admin_user.is_admin}")
        print(f"   is_active: {admin_user.is_active}")
        return True
    except Exception as e:
        print(f"[FEHLER] {e}")
        db.rollback()
        return False
    finally:
        db.close()

if __name__ == "__main__":
    print("=" * 60)
    print("Admin-Status Fix Script")
    print("=" * 60)
    fix_admin()

