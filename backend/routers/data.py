from typing import Annotated, List
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

import schemas, models
from database import get_db
from auth import get_current_active_user, get_current_admin_user

router = APIRouter(
    prefix="/data",
    tags=["Data Management"],
)

# --- Hilfsfunktionen ---

def get_dataset(db: Session, dataset_id: int):
    return db.query(models.Dataset).filter(models.Dataset.id == dataset_id).first()

# --- Endpunkte ---

@router.post("/", response_model=schemas.Dataset, status_code=status.HTTP_201_CREATED)
def create_dataset(
    dataset: schemas.DatasetCreate,
    current_user: Annotated[models.User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)]
):
    import logging
    from datetime import datetime, timezone
    logger = logging.getLogger(__name__)
    
    try:
        # Logge empfangene Daten (nur für erste 5 oder bei Fehlern)
        # Reduziere Logging, um Konsole nicht zu überfluten
        if not hasattr(create_dataset, '_log_count'):
            create_dataset._log_count = 0
        create_dataset._log_count += 1
        if create_dataset._log_count <= 5 or create_dataset._log_count % 100 == 0:
            logger.info(f"POST /data/ - Erstelle Dataset: order_id={dataset.order_id}, anbieter={dataset.anbieter}, kunde={dataset.kunde} (Gesamt: {create_dataset._log_count})")
        
        # Erstelle Dataset aus Pydantic-Schema
        dataset_dict = dataset.model_dump()
        
        # WICHTIG: Leere Rahmennummern müssen als None gespeichert werden, nicht als ""
        # SQLite behandelt leere Strings als identisch und verletzt den UNIQUE Constraint
        if 'rahmennummer' in dataset_dict:
            rahmennummer = dataset_dict['rahmennummer']
            rahmennummer_before = rahmennummer
            # Konvertiere leere Strings, None, "#", und andere ungültige Werte zu None
            if rahmennummer is None or rahmennummer == "" or (isinstance(rahmennummer, str) and (rahmennummer.strip() == "" or rahmennummer.strip() == "#")):
                dataset_dict['rahmennummer'] = None
            else:
                dataset_dict['rahmennummer'] = str(rahmennummer).strip()
        
        # WICHTIG: Setze created_at explizit, falls nicht vorhanden (für SQLite-Kompatibilität)
        # Das server_default funktioniert nicht immer zuverlässig, besonders bei SQLite
        if 'created_at' not in dataset_dict or dataset_dict['created_at'] is None:
            dataset_dict['created_at'] = datetime.now(timezone.utc)
        
        # Setze is_locked explizit, falls nicht vorhanden
        if 'is_locked' not in dataset_dict:
            dataset_dict['is_locked'] = False
        
        db_dataset = models.Dataset(**dataset_dict)
        db.add(db_dataset)
        db.commit()
        db.refresh(db_dataset)
        logger.info(f"POST /data/ - Dataset erfolgreich erstellt: ID={db_dataset.id}, order_id={db_dataset.order_id}")
        return db_dataset
    except IntegrityError as e:
        db.rollback()
        # Prüfe ob es ein UNIQUE constraint Fehler ist
        error_msg = str(e.orig) if hasattr(e, 'orig') else str(e)
        logger.warning(f"POST /data/ - IntegrityError: {error_msg}, order_id={dataset.order_id}")
        
        # #region agent log
        import json
        import os
        log_path = r"c:\Users\Alexander Sosgornik\Desktop\bike-leasing-windows\.cursor\debug.log"
        try:
            log_dir = os.path.dirname(log_path)
            if not os.path.exists(log_dir):
                os.makedirs(log_dir, exist_ok=True)
            with open(log_path, 'a', encoding='utf-8') as f:
                log_entry = {
                    "location": "routers/data.py:create_dataset:IntegrityError",
                    "message": "IntegrityError beim Erstellen",
                    "data": {
                        "order_id": dataset.order_id or "LEER",
                        "rahmennummer": str(dataset.rahmennummer) if dataset.rahmennummer is not None else "None",
                        "rahmennummer_type": type(dataset.rahmennummer).__name__ if dataset.rahmennummer is not None else "NoneType",
                        "anbieter": dataset.anbieter or "LEER",
                        "kunde": dataset.kunde or "LEER",
                        "error_msg": error_msg,
                        "is_rahmennummer_error": "rahmennummer" in error_msg.lower(),
                        "is_order_id_error": "order_id" in error_msg.lower()
                    },
                    "timestamp": int(__import__('time').time() * 1000),
                    "sessionId": "debug-session",
                    "runId": "run1",
                    "hypothesisId": "H1"
                }
                f.write(json.dumps(log_entry, ensure_ascii=False) + "\n")
                f.flush()
        except Exception:
            pass
        # #endregion
        
        if "UNIQUE constraint failed" in error_msg or "unique constraint" in error_msg.lower():
            # Finde den existierenden Datensatz - prüfe beide Felder
            existing = None
            
            # WICHTIG: Wenn der Fehler sich auf rahmennummer bezieht, suche zuerst nach rahmennummer
            # Das ist wichtig, weil es einen Datensatz mit derselben Rahmennummer geben könnte, aber anderer order_id
            if "rahmennummer" in error_msg.lower() and dataset.rahmennummer:
                existing = db.query(models.Dataset).filter(models.Dataset.rahmennummer == dataset.rahmennummer).first()
            
            # Wenn nicht gefunden, prüfe nach order_id (wenn vorhanden) - das ist der zuverlässigste Weg
            if not existing and dataset.order_id:
                existing = db.query(models.Dataset).filter(models.Dataset.order_id == dataset.order_id).first()
            
            # Wenn nicht gefunden und Fehler bezieht sich auf rahmennummer, suche nach Datensätzen mit leerer Rahmennummer
            if not existing and "rahmennummer" in error_msg.lower():
                # Wenn die neue rahmennummer None ist, gibt es vermutlich einen Datensatz mit leerer Rahmennummer ("") oder None
                if dataset.rahmennummer is None or dataset.rahmennummer == "":
                    # Suche nach Datensätzen mit leerer Rahmennummer ("")
                    existing = db.query(models.Dataset).filter(models.Dataset.rahmennummer == "").first()
                    # Wenn nicht gefunden, versuche nochmal nach order_id zu suchen
                    if not existing and dataset.order_id:
                        existing = db.query(models.Dataset).filter(models.Dataset.order_id == dataset.order_id).first()
            
            # #region agent log
            # Bestimme welche Suchmethode verwendet wurde
            search_method_used = "none"
            if existing:
                # Prüfe welche Suche erfolgreich war
                if "rahmennummer" in error_msg.lower() and dataset.rahmennummer:
                    # Prüfe ob die Rahmennummer übereinstimmt
                    if existing.rahmennummer == dataset.rahmennummer:
                        search_method_used = "rahmennummer"
                if search_method_used == "none" and dataset.order_id and existing.order_id == dataset.order_id:
                    search_method_used = "order_id"
            
            try:
                log_dir = os.path.dirname(log_path)
                if not os.path.exists(log_dir):
                    os.makedirs(log_dir, exist_ok=True)
                with open(log_path, 'a', encoding='utf-8') as f:
                    log_entry = {
                        "location": "routers/data.py:create_dataset:search_existing",
                        "message": "Suche nach existierendem Datensatz",
                        "data": {
                            "order_id": dataset.order_id or "LEER",
                            "rahmennummer": str(dataset.rahmennummer) if dataset.rahmennummer is not None else "None",
                            "existing_found": existing is not None,
                            "existing_id": existing.id if existing else None,
                            "existing_order_id": existing.order_id if existing else None,
                            "existing_rahmennummer": str(existing.rahmennummer) if existing and existing.rahmennummer is not None else ("None" if existing else "N/A"),
                            "search_method": search_method_used,
                            "error_refers_to": "rahmennummer" if "rahmennummer" in error_msg.lower() else ("order_id" if "order_id" in error_msg.lower() else "unknown")
                        },
                        "timestamp": int(__import__('time').time() * 1000),
                        "sessionId": "debug-session",
                        "runId": "run1",
                        "hypothesisId": "H1"
                    }
                    f.write(json.dumps(log_entry, ensure_ascii=False) + "\n")
                    f.flush()
            except Exception:
                pass
            # #endregion
            
            if existing:
                # Datensatz existiert bereits - gib 409 Conflict zurück MIT ID im Detail
                # Das Frontend kann dann direkt die ID verwenden statt zu suchen
                # Reduziere Logging, um Konsole nicht zu überfluten
                if not hasattr(create_dataset, '_conflict_count'):
                    create_dataset._conflict_count = 0
                create_dataset._conflict_count += 1
                if create_dataset._conflict_count <= 5 or create_dataset._conflict_count % 50 == 0:
                    logger.info(f"POST /data/ - Dataset existiert bereits: ID={existing.id}, order_id={existing.order_id}, rahmennummer={existing.rahmennummer}, neuer order_id={dataset.order_id}, neue rahmennummer={dataset.rahmennummer} (Gesamt: {create_dataset._conflict_count})")
                # WICHTIG: ID muss im Detail-String sein, damit Frontend sie extrahieren kann
                # Format: "Dataset already exists (ID: 123)" für einfache Regex-Extraktion
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Dataset already exists (ID: {existing.id}, order_id: '{existing.order_id}', rahmennummer: '{existing.rahmennummer}', Anbieter: '{existing.anbieter}')"
                )
            
            # WICHTIG: Auch wenn wir den existierenden Datensatz nicht finden konnten,
            # aber es ist ein UNIQUE constraint Fehler, geben wir 409 zurück (nicht 400)
            # Das Frontend kann dann versuchen, den Datensatz zu aktualisieren statt zu erstellen
            logger.warning(f"POST /data/ - UNIQUE constraint Fehler, aber existierender Datensatz nicht gefunden: order_id={dataset.order_id}, rahmennummer={dataset.rahmennummer}, error={error_msg}")
            
            # #region agent log
            try:
                log_dir = os.path.dirname(log_path)
                if not os.path.exists(log_dir):
                    os.makedirs(log_dir, exist_ok=True)
                # Versuche alle Datensätze mit leerer Rahmennummer zu finden
                all_empty_rahmennummer = db.query(models.Dataset).filter(
                    (models.Dataset.rahmennummer == "") | (models.Dataset.rahmennummer.is_(None))
                ).all()
                with open(log_path, 'a', encoding='utf-8') as f:
                    log_entry = {
                        "location": "routers/data.py:create_dataset:not_found",
                        "message": "Existierender Datensatz nicht gefunden",
                        "data": {
                            "order_id": dataset.order_id or "LEER",
                            "rahmennummer": str(dataset.rahmennummer) if dataset.rahmennummer is not None else "None",
                            "count_empty_rahmennummer": len(all_empty_rahmennummer),
                            "first_empty_ids": [d.id for d in all_empty_rahmennummer[:5]],
                            "error_msg": error_msg
                        },
                        "timestamp": int(__import__('time').time() * 1000),
                        "sessionId": "debug-session",
                        "runId": "run1",
                        "hypothesisId": "H1"
                    }
                    f.write(json.dumps(log_entry, ensure_ascii=False) + "\n")
                    f.flush()
            except Exception:
                pass
            # #endregion
            
            # WICHTIG: Auch hier sollte die Fehlermeldung konsistent sein
            # Versuche trotzdem nach order_id zu suchen, um ID zu finden
            existing_fallback = None
            if dataset.order_id:
                existing_fallback = db.query(models.Dataset).filter(models.Dataset.order_id == dataset.order_id).first()
            if not existing_fallback and dataset.rahmennummer:
                existing_fallback = db.query(models.Dataset).filter(models.Dataset.rahmennummer == dataset.rahmennummer).first()
            
            if existing_fallback:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Dataset already exists (ID: {existing_fallback.id}, order_id: '{existing_fallback.order_id}', rahmennummer: '{existing_fallback.rahmennummer}', Anbieter: '{existing_fallback.anbieter}')"
                )
            
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Dataset with order_id '{dataset.order_id}' or rahmennummer '{dataset.rahmennummer}' already exists (UNIQUE constraint violated)"
            )
        
        # Anderer Integrity-Fehler
        logger.error(f"POST /data/ - 400 Bad Request: Database integrity error: {error_msg}, order_id={dataset.order_id}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Database integrity error: {error_msg}"
        )
    except Exception as e:
        db.rollback()
        logger.error(f"POST /data/ - Unerwarteter Fehler: {str(e)}, order_id={dataset.order_id}, error_type={type(e).__name__}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Unexpected error: {str(e)}"
        )

@router.get("/", response_model=List[schemas.Dataset])
def read_datasets(
    current_user: Annotated[models.User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)]
):
    return db.query(models.Dataset).all()

@router.post("/{dataset_id}/lock", response_model=schemas.Dataset)
def lock_dataset(
    dataset_id: int,
    current_user: Annotated[models.User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)]
):
    db_dataset = get_dataset(db, dataset_id)
    if not db_dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")

    if db_dataset.is_locked and db_dataset.locked_by_user_id != current_user.id:
        # Kennzeichnung im System, welcher Mitarbeiter aktuell an welchem Datensatz arbeitet.
        # Hier muss der Benutzername des Sperrenden zurückgegeben werden.
        locking_user = db_dataset.locked_by_user
        raise HTTPException(
            status_code=409,
            detail=f"Dataset is currently locked by user {locking_user.employee_id}"
        )

    # Sperrmechanismus pro Datensatz, sodass nur ein Mitarbeiter aktiv bearbeiten kann.
    db_dataset.is_locked = True
    db_dataset.locked_by_user_id = current_user.id
    # WICHTIG: Status NICHT automatisch auf "In Bearbeitung" setzen beim Lock
    # Der Status wird vom Benutzer gesetzt, nicht automatisch
    # db_dataset.status = "In Bearbeitung" # ENTFERNT - Status sollte nicht automatisch geändert werden
    db.commit()
    db.refresh(db_dataset)
    return db_dataset

@router.post("/{dataset_id}/unlock", response_model=schemas.Dataset)
def unlock_dataset(
    dataset_id: int,
    current_user: Annotated[models.User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)]
):
    db_dataset = get_dataset(db, dataset_id)
    if not db_dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")

    if db_dataset.locked_by_user_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only unlock datasets you have locked."
        )

    db_dataset.is_locked = False
    db_dataset.locked_by_user_id = None
    # WICHTIG: Status NICHT ändern beim Unlock - der Status bleibt wie er ist
    # db_dataset.status = "Frei" # ENTFERNT - Status sollte nicht automatisch geändert werden
    db.commit()
    db.refresh(db_dataset)
    return db_dataset

@router.put("/{dataset_id}", response_model=schemas.Dataset)
def update_dataset(
    dataset_id: int,
    dataset: schemas.DatasetUpdate,
    current_user: Annotated[models.User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)]
):
    db_dataset = get_dataset(db, dataset_id)
    if not db_dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")

    # Prüfen, ob der Benutzer den Datensatz gesperrt hat
    if not db_dataset.is_locked or db_dataset.locked_by_user_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="Dataset must be locked by you before updating."
        )

    # Aktualisiere nur die übergebenen Felder (exclude_unset=True)
    # WICHTIG: exclude_unset=True bedeutet, dass nur Felder aktualisiert werden, die explizit gesetzt sind
    # exclude_none=False bedeutet, dass auch null-Werte aktualisiert werden
    update_data = dataset.model_dump(exclude_unset=True, exclude_none=False)
    
    # WICHTIG: Leere Rahmennummern müssen als None gespeichert werden, nicht als ""
    # SQLite behandelt leere Strings als identisch und verletzt den UNIQUE Constraint
    if 'rahmennummer' in update_data:
        rahmennummer = update_data['rahmennummer']
        # Konvertiere leere Strings, None, "#", und andere ungültige Werte zu None
        if rahmennummer is None or rahmennummer == "" or (isinstance(rahmennummer, str) and (rahmennummer.strip() == "" or rahmennummer.strip() == "#")):
            update_data['rahmennummer'] = None
        else:
            update_data['rahmennummer'] = str(rahmennummer).strip()
    
    # OPTIMIERUNG: Überspringe unveränderte Werte
    # Prüfe für jedes Feld, ob sich der Wert wirklich geändert hat
    changed_fields = []
    skipped_fields = []
    
    # WICHTIG: Für JobRad muss service_budget IMMER aktualisiert werden, auch wenn gleich
    # Das ist wichtig, weil service_budget aus der Excel-Datei kommt und synchronisiert werden muss
    is_jobrad = db_dataset.anbieter and "jobrad" in str(db_dataset.anbieter).lower()
    force_update_service_budget = is_jobrad and 'service_budget' in update_data
    
    # Debug-Logging für JobRad service_budget Updates
    logger = logging.getLogger(__name__)
    is_jobrad = db_dataset.anbieter and "jobrad" in str(db_dataset.anbieter).lower()
    if is_jobrad:
        current_service_budget = getattr(db_dataset, 'service_budget', None)
        new_service_budget = update_data.get('service_budget')
        if 'service_budget' in update_data:
            logger.info(f"UPDATE /data/{dataset_id} - JobRad service_budget wird aktualisiert: '{current_service_budget}' → '{new_service_budget}' (order_id={db_dataset.order_id})")
        else:
            logger.warning(f"UPDATE /data/{dataset_id} - JobRad service_budget FEHLT im Payload! (order_id={db_dataset.order_id}, current={current_service_budget})")
    
    for key, value in update_data.items():
        current_value = getattr(db_dataset, key, None)
        
        # WICHTIG: service_budget für JobRad IMMER aktualisieren, auch wenn gleich
        # Das stellt sicher, dass Service-Paket-Daten aus Excel immer synchronisiert werden
        if key == 'service_budget' and force_update_service_budget:
            setattr(db_dataset, key, value)
            changed_fields.append(key)
            continue
        
        # Normalisiere Werte für Vergleich (None und leere Strings sind gleich)
        current_normalized = current_value if current_value is not None else None
        new_normalized = value if value is not None else None
        
        # Für Listen/Arrays: JSON-Vergleich
        if isinstance(current_normalized, list) and isinstance(new_normalized, list):
            import json
            if json.dumps(current_normalized, sort_keys=True) == json.dumps(new_normalized, sort_keys=True):
                skipped_fields.append(key)
                continue
        
        # Für Strings: Trim und Vergleich
        elif isinstance(current_normalized, str) and isinstance(new_normalized, str):
            if current_normalized.strip() == new_normalized.strip():
                skipped_fields.append(key)
                continue
        
        # Standard-Vergleich
        elif current_normalized == new_normalized:
            skipped_fields.append(key)
            continue
        
        # Wert hat sich geändert - aktualisiere
        setattr(db_dataset, key, value)
        changed_fields.append(key)
    
    # Debug-Logging nur wenn Änderungen vorhanden
    if changed_fields:
        print(f"🔍 DEBUG update_dataset (ID {dataset_id}): {len(changed_fields)} Felder geändert: {', '.join(changed_fields)}")
        if skipped_fields:
            print(f"   ⏭️ {len(skipped_fields)} Felder unverändert (übersprungen): {', '.join(skipped_fields[:5])}{'...' if len(skipped_fields) > 5 else ''}")
    else:
        print(f"⏭️ update_dataset (ID {dataset_id}): Keine Änderungen - alle Felder unverändert")

    db.commit()
    db.refresh(db_dataset)
    return db_dataset

@router.delete("/{dataset_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_dataset(
    dataset_id: int,
    current_user: Annotated[models.User, Depends(get_current_active_user)],
    db: Annotated[Session, Depends(get_db)]
):
    """Löscht einen Datensatz dauerhaft aus der Datenbank"""
    db_dataset = get_dataset(db, dataset_id)
    if not db_dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    # Prüfen, ob der Benutzer den Datensatz gesperrt hat (optional, aber empfohlen)
    # Wenn der Datensatz gesperrt ist, sollte er vom aktuellen Benutzer gesperrt sein
    if db_dataset.is_locked and db_dataset.locked_by_user_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="Dataset is locked by another user. Please unlock it first."
        )
    
    # Lösche den Datensatz
    db.delete(db_dataset)
    db.commit()
    
    return None
