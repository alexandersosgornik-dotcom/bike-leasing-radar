from sqlalchemy import Boolean, Column, Integer, String, DateTime, ForeignKey, Float, Text, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(String, unique=True, index=True) # Mitarbeiter-ID
    name = Column(String) # Name des Mitarbeiters (z.B. "Andreas Müller")
    hashed_password = Column(String)
    is_admin = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)

    # Beziehung zu den Datensätzen, die der Benutzer bearbeitet
    locked_datasets = relationship("Dataset", back_populates="locked_by_user")

class Dataset(Base):
    __tablename__ = "datasets"

    # Primärschlüssel & Identifikation
    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(String, unique=True, index=True)  # OrderID aus Frontend
    
    # Kundeninformationen
    kundennummer = Column(String, index=True)
    kunde = Column(String, index=True)  # Kundenname
    unternehmen = Column(String)
    telefon = Column(String)
    email = Column(String)
    ort = Column(String)
    plz = Column(String)
    
    # Vertragsinformationen
    start = Column(String)  # Vertragsbeginn (Format: YYYY-MM-DD)
    ende = Column(String)   # Vertragsende (Format: YYYY-MM-DD)
    leasingrate = Column(Float)
    anbieter = Column(String)
    
    # Fahrradinformationen
    produkt = Column(String)
    marke = Column(String)
    fahrradtyp = Column(String)
    rahmennummer = Column(String, unique=True, index=True)
    
    # Service & Termine
    service_termin = Column(String)  # Format: YYYY-MM-DDTHH:MM
    geschaetzter_aufwand = Column(String)  # z.B. "2.5" Stunden
    geschaetzte_kosten = Column(String)    # z.B. "150" Euro
    service_budget = Column(String)  # Geändert von Float zu String, um "3/3", "500 €", etc. zu speichern
    letzte_inspektion = Column(String)  # Format: YYYY-MM-DD
    service_status = Column(String)
    service_informationen = Column(Text)  # Freitextfeld für Serviceinformationen (z.B. "Werkstatt Termin buchen für erstes Leasingjahr")
    
    # Beratungstermin
    beratungstermin_datum = Column(String)  # Format: YYYY-MM-DDTHH:MM
    beratungstermin_erinnerung = Column(String, default="1_day")  # z.B. "1_day", "3_days", "1_week"
    
    # Workflow & Status
    status = Column(String, default="Nicht kontaktiert", index=True)  # Frei, In Bearbeitung, Abgeschlossen, etc.
    mitarbeiter = Column(String)  # Zugewiesener Mitarbeiter (employee_id)
    notizen = Column(Text)  # Freitextfeld für Notizen
    historie = Column(JSON)  # JSON-Array mit Änderungshistorie
    
    # Sperrmechanismus (für Mehrbenutzerbetrieb)
    is_locked = Column(Boolean, default=False)
    locked_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # Fremdschlüssel zum Benutzer, der den Datensatz gesperrt hat
    locked_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    locked_by_user = relationship("User", back_populates="locked_datasets")

    # Audit Log
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
