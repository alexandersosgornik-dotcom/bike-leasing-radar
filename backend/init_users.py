import os
import sys
from sqlalchemy.orm import Session
from passlib.context import CryptContext

# Fügen Sie das Backend-Verzeichnis zum Pfad hinzu, um Module zu importieren
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from database import SessionLocal, engine, Base
import models
from auth import get_password_hash

# Erstelle die Datenbanktabellen (falls nicht vorhanden)
Base.metadata.create_all(bind=engine)

# Passwort-Hashing-Kontext
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def create_initial_users(db: Session):
    """Erstellt den Admin-Benutzer und den Standardbenutzer '776', falls sie nicht existieren."""
    
    # 1. Admin-Benutzer erstellen
    admin_employee_id = "admin"
    admin_user = db.query(models.User).filter(models.User.employee_id == admin_employee_id).first()
    
    if not admin_user:
        # Hashing des Standardpassworts (z.B. "admin")
        hashed_password = get_password_hash("admin")
        
        admin_user = models.User(
            employee_id=admin_employee_id,
            hashed_password=hashed_password,
            is_admin=True,
            is_active=True
        )
        db.add(admin_user)
        db.commit()
        db.refresh(admin_user)
        print(f"INFO: Admin user '{admin_employee_id}' created successfully.")
    else:
        print(f"INFO: Admin user '{admin_employee_id}' already exists. Skipping creation.")

    # 2. Standardbenutzer '776' erstellen (Andreas)
    default_employee_id = "776"
    default_user = db.query(models.User).filter(models.User.employee_id == default_employee_id).first()
    
    if not default_user:
        # Hashing des Standardpassworts (z.B. "776")
        hashed_password = get_password_hash("776")
        
        default_user = models.User(
            employee_id=default_employee_id,
            hashed_password=hashed_password,
            is_admin=False,
            is_active=True
        )
        db.add(default_user)
        db.commit()
        db.refresh(default_user)
        print(f"INFO: Default user '{default_employee_id}' created successfully.")
    else:
        print(f"INFO: Default user '{default_employee_id}' already exists. Skipping creation.")

if __name__ == "__main__":
    db = SessionLocal()
    try:
        create_initial_users(db)
    except Exception as e:
        print(f"ERROR: Failed to create initial users: {e}")
    finally:
        db.close()
