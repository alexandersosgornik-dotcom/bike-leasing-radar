from datetime import datetime, timedelta, timezone
from typing import Annotated
import os

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session

import models, schemas
import database

# --- Konfiguration aus Umgebungsvariablen ---
SECRET_KEY = os.getenv("SECRET_KEY", "WARNUNG_Standardschlüssel_Bitte_in_Produktion_ändern_32_Zeichen_Minimum")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))

# Warnung ausgeben, wenn der Standard-Secret-Key verwendet wird
if SECRET_KEY.startswith("WARNUNG"):
    print("\n" + "="*80)
    print("SICHERHEITSWARNUNG: Es wird der Standard-SECRET_KEY verwendet!")
    print("Bitte setze die Umgebungsvariable SECRET_KEY für die Produktion.")
    print("Generiere einen sicheren Schlüssel mit: openssl rand -hex 32")
    print("="*80 + "\n")

# --- Passwort-Hashing ---
pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")

def verify_password(plain_password, hashed_password):
    """Überprüft, ob das eingegebene Passwort mit dem gehashten Passwort übereinstimmt."""
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    """Erstellt einen Hash aus dem Passwort."""
    return pwd_context.hash(password)

# --- JWT-Token-Management ---
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/token")

def create_access_token(data: dict, expires_delta: timedelta | None = None):
    """Erstellt einen JWT-Access-Token."""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def get_user_by_employee_id(db: Session, employee_id: str):
    """Findet einen Benutzer anhand der Mitarbeiter-ID."""
    return db.query(models.User).filter(models.User.employee_id == employee_id).first()

def get_current_user(db: Annotated[Session, Depends(database.get_db)], token: Annotated[str, Depends(oauth2_scheme)]):
    """Gibt den aktuellen Benutzer basierend auf dem JWT-Token zurück."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        employee_id: str = payload.get("sub")
        if employee_id is None:
            raise credentials_exception
        token_data = schemas.TokenData(employee_id=employee_id)
    except JWTError:
        raise credentials_exception
    user = get_user_by_employee_id(db, employee_id=token_data.employee_id)
    if user is None:
        raise credentials_exception
    return user

def get_current_active_user(current_user: Annotated[models.User, Depends(get_current_user)]):
    """Überprüft, ob der aktuelle Benutzer aktiv ist."""
    if not current_user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
    return current_user

def get_current_admin_user(current_user: Annotated[models.User, Depends(get_current_active_user)]):
    """Überprüft, ob der aktuelle Benutzer Admin-Rechte hat."""
    if not current_user.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")
    return current_user
