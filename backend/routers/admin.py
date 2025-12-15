from typing import Annotated, List
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from datetime import datetime, timedelta

import schemas, models
from database import get_db
from auth import get_current_admin_user

router = APIRouter(
    prefix="/admin",
    tags=["Admin & Statistics"],
    dependencies=[Depends(get_current_admin_user)] # Nur Admins haben Zugriff
)

# --- Pydantic Schemas für Statistiken ---

class EmployeeStatus(schemas.UserBase):
    id: int
    is_active: bool
    current_dataset_title: str | None = None

    class Config:
        from_attributes = True

class WeeklyReport(BaseModel):
    employee_id: str
    total_work_time_seconds: int
    cases_processed: int

class MonthlyReport(BaseModel):
    month: int
    year: int
    total_work_time_seconds: int
    cases_processed: int

# --- Endpunkte ---

@router.get("/status", response_model=List[EmployeeStatus])
def get_employee_status(db: Annotated[Session, Depends(get_db)]):
    """Übersicht aller angemeldeten Mitarbeiter und deren aktuellen Datensatz."""
    
    # Hole alle Benutzer
    users = db.query(models.User).all()
    
    status_list = []
    for user in users:
        # Finde den Datensatz, den der Benutzer aktuell gesperrt hat
        locked_dataset = db.query(models.Dataset).filter(
            models.Dataset.locked_by_user_id == user.id
        ).first()
        
        current_dataset_label = "Frei"
        if locked_dataset:
            current_dataset_label = (
                locked_dataset.kunde
                or locked_dataset.order_id
                or locked_dataset.produkt
                or f"Datensatz #{locked_dataset.id}"
            )
        
        status_list.append(EmployeeStatus(
            id=user.id,
            employee_id=user.employee_id,
            is_active=user.is_active,
            current_dataset_title=current_dataset_label
        ))
        
    return status_list

@router.get("/datasets", response_model=List[schemas.Dataset])
def get_all_datasets(db: Annotated[Session, Depends(get_db)]):
    """Historie aller Datensatz-Bearbeitungen (vereinfacht)."""
    return db.query(models.Dataset).all()

@router.get("/stats/weekly", response_model=List[WeeklyReport])
def get_weekly_stats(db: Annotated[Session, Depends(get_db)]):
    """Wöchentliche Auswertung: Gesamtarbeitszeit pro Mitarbeiter und Fall."""
    
    # Da wir keine echte Zeiterfassung haben, simulieren wir die Daten.
    # In einer echten Implementierung würde hier eine komplexe DB-Abfrage stehen.
    
    # Beispiel-Simulation:
    return [
        WeeklyReport(employee_id="admin", total_work_time_seconds=3600 * 40, cases_processed=15),
        WeeklyReport(employee_id="user1", total_work_time_seconds=3600 * 35, cases_processed=12),
    ]

@router.get("/stats/monthly", response_model=List[MonthlyReport])
def get_monthly_stats(db: Annotated[Session, Depends(get_db)]):
    """Monatliche Auswertung: Zeitaufwand und Fallanzahl."""
    
    # Beispiel-Simulation:
    now = datetime.now()
    return [
        MonthlyReport(month=now.month, year=now.year, total_work_time_seconds=3600 * 160, cases_processed=60),
        MonthlyReport(month=(now - timedelta(days=30)).month, year=(now - timedelta(days=30)).year, total_work_time_seconds=3600 * 150, cases_processed=55),
    ]

# --- Benutzerverwaltung ---

@router.get("/users", response_model=List[schemas.User])
def get_all_users(db: Annotated[Session, Depends(get_db)]):
    """Hole alle Benutzer."""
    return db.query(models.User).all()

@router.post("/users", response_model=schemas.User, status_code=status.HTTP_201_CREATED)
def create_user(
    user_data: schemas.UserCreate,
    db: Annotated[Session, Depends(get_db)]
):
    """Erstelle einen neuen Benutzer."""
    from auth import get_user_by_employee_id, get_password_hash
    
    existing_user = get_user_by_employee_id(db, user_data.employee_id)
    if existing_user:
        raise HTTPException(status_code=400, detail="Employee ID already exists")
    
    # Passwort: Falls angegeben verwenden, sonst employee_id als Standard
    password_to_hash = user_data.password if user_data.password else user_data.employee_id
    hashed_password = get_password_hash(password_to_hash)
    new_user = models.User(
        employee_id=user_data.employee_id,
        name=user_data.name if hasattr(user_data, 'name') else None,
        hashed_password=hashed_password,
        is_admin=user_data.is_admin if hasattr(user_data, 'is_admin') else False,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@router.put("/users/{user_id}", response_model=schemas.User)
def update_user(
    user_id: int,
    user_data: schemas.UserUpdate,
    db: Annotated[Session, Depends(get_db)]
):
    """Aktualisiere einen Benutzer."""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user_data.name is not None:
        user.name = user_data.name
    if user_data.is_active is not None:
        user.is_active = user_data.is_active
    if user_data.is_admin is not None:
        user.is_admin = user_data.is_admin
    
    db.commit()
    db.refresh(user)
    return user

@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    db: Annotated[Session, Depends(get_db)]
):
    """Lösche einen Benutzer."""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    db.delete(user)
    db.commit()
    return None
