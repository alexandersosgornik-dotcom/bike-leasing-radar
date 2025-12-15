from datetime import timedelta
from typing import Annotated
import os

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from pydantic import BaseModel

import schemas, models
from database import get_db
from auth import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    create_access_token,
    verify_password,
    get_user_by_employee_id,
    get_password_hash,
    get_current_active_user
)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)

# --- Pydantic Schema für vereinfachtes Login ---

class SimpleLoginRequest(BaseModel):
    employee_id: str

class ChangePasswordRequest(BaseModel):
    old_password: str
    new_password: str

# --- Konfiguration ---
# Aktiviere/Deaktiviere das vereinfachte Login (nur ID, kein Passwort)
# Für Entwicklung per Default aktiv, in Produktion muss explizit erlaubt werden.
environment = os.getenv("ENVIRONMENT", "development").lower()
default_simple_login = "true" if environment == "development" else "false"
ENABLE_SIMPLE_LOGIN = os.getenv("ENABLE_SIMPLE_LOGIN", default_simple_login).lower() == "true"

# --- Endpunkte ---

@router.post("/token", response_model=schemas.Token)
async def login_for_access_token(
    form_data: Annotated[OAuth2PasswordRequestForm, Depends()],
    db: Annotated[Session, Depends(get_db)]
):
    """
    Traditionelles Login mit Passwort (OAuth2).
    
    - **username**: Mitarbeiter-ID
    - **password**: Passwort des Benutzers
    """
    user = get_user_by_employee_id(db, employee_id=form_data.username)
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect employee ID or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Prüfe, ob der Benutzer aktiv ist
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive"
        )
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.employee_id}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@router.options("/login-simple")
async def options_login_simple():
    """OPTIONS-Handler für CORS Preflight bei /auth/login-simple"""
    return {}

@router.post("/login-simple", response_model=schemas.Token)
async def login_simple(
    request: SimpleLoginRequest,
    db: Annotated[Session, Depends(get_db)]
):
    """
    Vereinfachtes Login: Nur Mitarbeiter-ID erforderlich (z.B. '776' für Andreas).
    
    **ACHTUNG**: Dieser Endpunkt ist nur für interne Entwicklung gedacht!
    Für Produktionsumgebungen sollte ENABLE_SIMPLE_LOGIN=false gesetzt werden.
    
    - **employee_id**: Mitarbeiter-ID
    """
    
    # Prüfe, ob das vereinfachte Login aktiviert ist
    if not ENABLE_SIMPLE_LOGIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Simple login is disabled. Please use the standard login with password."
        )
    
    # Versuche, den Benutzer zu finden
    user = get_user_by_employee_id(db, employee_id=request.employee_id)
    
    # SICHERHEIT: Benutzer muss existieren und vom Admin angelegt worden sein
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Mitarbeiter-ID nicht gefunden. Bitte wenden Sie sich an den Administrator, um einen Zugang zu erhalten.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Prüfe, ob der Benutzer aktiv ist
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Benutzerkonto ist inaktiv. Bitte wenden Sie sich an den Administrator."
        )
    
    # Erstelle einen Access Token
    access_token_expires = timedelta(minutes=60)  # Längere Session als standard
    access_token = create_access_token(
        data={"sub": user.employee_id}, expires_delta=access_token_expires
    )
    
    return {
        "access_token": access_token, 
        "token_type": "bearer",
        "user_name": user.name or user.employee_id,  # Name oder fallback auf employee_id
        "is_admin": user.is_admin  # Admin-Status zurückgeben
    }

@router.post("/register", response_model=schemas.User, status_code=status.HTTP_201_CREATED)
def register_user(user: schemas.UserCreate, db: Annotated[Session, Depends(get_db)]):
    """
    Registriere einen neuen Benutzer.
    
    - **employee_id**: Eindeutige Mitarbeiter-ID
    - **password**: Passwort (wird gehasht gespeichert)
    - **is_admin**: Admin-Berechtigung (optional, Standard: false)
    """
    db_user = get_user_by_employee_id(db, employee_id=user.employee_id)
    if db_user:
        raise HTTPException(status_code=400, detail="Employee ID already registered")
    
    hashed_password = get_password_hash(user.password)
    db_user = models.User(
        employee_id=user.employee_id,
        hashed_password=hashed_password,
        is_admin=user.is_admin if hasattr(user, 'is_admin') else False
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

@router.post("/init_admin", response_model=schemas.User)
def init_admin(db: Annotated[Session, Depends(get_db)]):
    """
    Initialisiere einen Admin-Benutzer (nur beim ersten Start).
    
    Erstellt einen Admin-Benutzer mit:
    - **employee_id**: admin
    - **password**: admin (BITTE SOFORT ÄNDERN!)
    
    Dieser Endpunkt funktioniert nur, wenn noch keine Benutzer in der Datenbank existieren.
    """
    # Nur erstellen, wenn noch kein Benutzer existiert
    if db.query(models.User).count() == 0:
        hashed_password = get_password_hash("admin")
        db_user = models.User(
            employee_id="admin",
            hashed_password=hashed_password,
            is_admin=True
        )
        db.add(db_user)
        db.commit()
        db.refresh(db_user)
        return db_user
    raise HTTPException(status_code=400, detail="Admin user already initialized")

@router.post("/change-password")
async def change_password(
    request: ChangePasswordRequest,
    current_user: Annotated[models.User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)]
):
    """
    Ändere das Passwort des aktuellen Benutzers.
    
    - **old_password**: Aktuelles Passwort
    - **new_password**: Neues Passwort
    """
    # Überprüfe das alte Passwort
    if not verify_password(request.old_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect password"
        )
    
    # Setze das neue Passwort
    current_user.hashed_password = get_password_hash(request.new_password)
    db.commit()
    
    return {"message": "Password changed successfully"}

@router.get("/me", response_model=schemas.User)
def get_current_user_info(
    current_user: Annotated[models.User, Depends(get_current_active_user)]
):
    """
    Gibt Informationen über den aktuellen Benutzer zurück.
    """
    return current_user

@router.post("/fix-admin")
def fix_admin_user(db: Annotated[Session, Depends(get_db)]):
    """
    Setzt den Admin-Status für den Benutzer "admin" (nur für Entwicklung).
    
    Dieser Endpunkt setzt is_admin=True für den Benutzer mit employee_id="admin".
    """
    admin_user = get_user_by_employee_id(db, employee_id="admin")
    if not admin_user:
        raise HTTPException(status_code=404, detail="Admin user not found")
    
    admin_user.is_admin = True
    admin_user.is_active = True
    db.commit()
    db.refresh(admin_user)
    
    return {
        "message": "Admin status set successfully",
        "user": {
            "employee_id": admin_user.employee_id,
            "is_admin": admin_user.is_admin,
            "is_active": admin_user.is_active
        }
    }
