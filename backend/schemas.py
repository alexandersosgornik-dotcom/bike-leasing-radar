from pydantic import BaseModel, Field
from typing import Optional, List, Any
from datetime import datetime

# --- User Schemas ---

class UserBase(BaseModel):
    employee_id: str = Field(..., description="Eindeutige Mitarbeiter-ID")
    name: Optional[str] = Field(None, description="Name des Mitarbeiters")

class UserCreate(UserBase):
    password: Optional[str] = Field(None, description="Passwort des Mitarbeiters (optional, wird auf employee_id gesetzt falls nicht angegeben)")
    is_admin: bool = False

class UserUpdate(BaseModel):
    name: Optional[str] = None
    is_active: Optional[bool] = None
    is_admin: Optional[bool] = None

class User(UserBase):
    id: int
    is_active: bool
    is_admin: bool

    class Config:
        from_attributes = True

# --- Dataset Schemas ---

class DatasetBase(BaseModel):
    # Identifikation
    order_id: Optional[str] = None
    
    # Kundeninformationen
    kundennummer: Optional[str] = None
    kunde: Optional[str] = None
    unternehmen: Optional[str] = None
    telefon: Optional[str] = None
    email: Optional[str] = None
    ort: Optional[str] = None
    plz: Optional[str] = None
    
    # Vertragsinformationen
    start: Optional[str] = None
    ende: Optional[str] = None
    leasingrate: Optional[float] = None
    anbieter: Optional[str] = None
    
    # Fahrradinformationen
    produkt: Optional[str] = None
    marke: Optional[str] = None
    fahrradtyp: Optional[str] = None
    rahmennummer: Optional[str] = None
    
    # Service & Termine
    service_termin: Optional[str] = None
    geschaetzter_aufwand: Optional[str] = None
    geschaetzte_kosten: Optional[str] = None
    service_budget: Optional[str] = None  # Geändert von float zu str, um "3/3", "500 €", etc. zu speichern
    letzte_inspektion: Optional[str] = None
    service_status: Optional[str] = None
    service_informationen: Optional[str] = None  # Freitextfeld für Serviceinformationen
    
    # Beratungstermin
    beratungstermin_datum: Optional[str] = None
    beratungstermin_erinnerung: Optional[str] = "1_day"
    
    # Workflow & Status
    status: Optional[str] = "Nicht kontaktiert"
    mitarbeiter: Optional[str] = None
    notizen: Optional[str] = None
    historie: Optional[List[Any]] = []

class DatasetCreate(DatasetBase):
    pass

class DatasetUpdate(BaseModel):
    # Alle Felder optional für Updates
    order_id: Optional[str] = None
    kundennummer: Optional[str] = None
    kunde: Optional[str] = None
    unternehmen: Optional[str] = None
    telefon: Optional[str] = None
    email: Optional[str] = None
    ort: Optional[str] = None
    plz: Optional[str] = None
    start: Optional[str] = None
    ende: Optional[str] = None
    leasingrate: Optional[float] = None
    anbieter: Optional[str] = None
    produkt: Optional[str] = None
    marke: Optional[str] = None
    fahrradtyp: Optional[str] = None
    rahmennummer: Optional[str] = None
    service_termin: Optional[str] = None
    geschaetzter_aufwand: Optional[str] = None
    geschaetzte_kosten: Optional[str] = None
    service_budget: Optional[str] = None  # Geändert von float zu str, um "3/3", "500 €", etc. zu speichern
    letzte_inspektion: Optional[str] = None
    service_status: Optional[str] = None
    service_informationen: Optional[str] = None  # Freitextfeld für Serviceinformationen
    beratungstermin_datum: Optional[str] = None
    beratungstermin_erinnerung: Optional[str] = None
    status: Optional[str] = None
    mitarbeiter: Optional[str] = None
    notizen: Optional[str] = None
    historie: Optional[List[Any]] = None

class Dataset(DatasetBase):
    id: int
    is_locked: bool
    locked_at: Optional[datetime] = None
    locked_by_user_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# --- Auth Schemas ---

class Token(BaseModel):
    access_token: str
    token_type: str
    user_name: Optional[str] = None  # Name des Benutzers für die Anzeige
    is_admin: Optional[bool] = False  # Admin-Status

class TokenData(BaseModel):
    employee_id: Optional[str] = None
