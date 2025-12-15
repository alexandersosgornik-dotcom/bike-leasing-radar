from sqlalchemy.orm import Session
import models, database
from auth import get_password_hash

def init_datasets(db: Session):
    # Prüfen, ob bereits Datensätze vorhanden sind
    if db.query(models.Dataset).count() == 0:
        datasets_to_create = [
            {"title": "Kunde Müller - Leasingvertrag 12345"},
            {"title": "Kunde Schmidt - Leasingvertrag 67890"},
            {"title": "Kunde Huber - Anfrage E-Bike"},
            {"title": "Kunde Wagner - Vertragsverlängerung"},
        ]
        for data in datasets_to_create:
            db_dataset = models.Dataset(**data)
            db.add(db_dataset)
        db.commit()
        print("Initial datasets created.")
    else:
        print("Datasets already exist.")

if __name__ == "__main__":
    # Erstelle die Datenbanktabellen, falls sie noch nicht existieren
    models.Base.metadata.create_all(bind=database.engine)
    
    # Hole eine Datenbank-Session
    db = database.SessionLocal()
    
    # Initialisiere Datensätze
    init_datasets(db)
    
    # Initialisiere Admin-Benutzer (falls noch nicht geschehen)
    if db.query(models.User).filter(models.User.employee_id == "admin").count() == 0:
        hashed_password = get_password_hash("admin")
        db_user = models.User(
            employee_id="admin",
            hashed_password=hashed_password,
            is_admin=True
        )
        db.add(db_user)
        db.commit()
        print("Initial admin user 'admin' created.")
    else:
        print("Admin user already exists.")
        
    db.close()
