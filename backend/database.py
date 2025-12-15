from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os

# Datenbank-URL aus Umgebungsvariablen laden
# Für Entwicklung: SQLite (Standard)
# Für Produktion: PostgreSQL
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    f"sqlite:///{os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sql_app.db')}"
)

# PostgreSQL-spezifische Anpassungen
# Wenn die URL mit 'postgres://' beginnt, ersetze durch 'postgresql://'
# (für Kompatibilität mit einigen Hosting-Plattformen wie Heroku)
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

# Engine-Konfiguration abhängig vom Datenbanktyp
if DATABASE_URL.startswith("sqlite"):
    # SQLite-spezifische Konfiguration
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False},
        pool_pre_ping=True  # Überprüft Verbindungen vor der Verwendung
    )
else:
    # PostgreSQL-spezifische Konfiguration
    engine = create_engine(
        DATABASE_URL,
        pool_size=10,  # Anzahl der dauerhaften Verbindungen im Pool
        max_overflow=20,  # Maximale Anzahl zusätzlicher Verbindungen
        pool_pre_ping=True,  # Überprüft Verbindungen vor der Verwendung
        pool_recycle=3600,  # Recycelt Verbindungen nach 1 Stunde
        echo=False  # Setze auf True für SQL-Debugging
    )

# SessionLocal ist die Datenbank-Session-Klasse
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base wird verwendet, um die Datenbankmodelle zu erstellen
Base = declarative_base()

# Dependency, um eine Datenbank-Session für jeden Request zu erhalten
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
