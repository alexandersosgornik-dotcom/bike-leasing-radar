// src/hooks/useData.js
import { useEffect, useState, useRef } from "react";
import { makeDemoContracts, isInProgress, normalizeServiceBudget } from "../utils/helpers";
import { api } from "../utils/api";

const CONTRACT_STORAGE_KEY = "blr_contracts_v2";
const EMPLOYEE_STORAGE_KEY = "blr_employees";
const SETTINGS_STORAGE_KEY = "blr_settings";

const ENABLE_LOCAL_CACHE = String(import.meta.env.VITE_ENABLE_LOCAL_CACHE || "false").toLowerCase() === "true";
const DEFAULT_MATCH_KEYS = ["OrderID", "Rahmennummer", "Email"];
const DATASET_MATCH_KEYS = ["order_id", "rahmennummer", "email"];

const normalizeKeyValue = (value) => String(value || "").trim().toLowerCase();

const getContractMatchKey = (contract, keys = DEFAULT_MATCH_KEYS) => {
  if (!contract) return null;
  for (const key of keys) {
    const value = contract?.[key];
    if (value && String(value).trim() !== "") {
      return `${key}:${normalizeKeyValue(value)}`;
    }
  }
  return null;
};

const getDatasetMatchKey = (dataset, keys = DATASET_MATCH_KEYS) => {
  if (!dataset) return null;
  for (const key of keys) {
    const value = dataset?.[key];
    if (value && String(value).trim() !== "") {
      return `${key}:${normalizeKeyValue(value)}`;
    }
  }
  return null;
};

// Konvertiert Backend-Datasets in Frontend-Verträge
const FOLLOW_UP_INTERVAL_DAYS = 14;

function datasetToContract(dataset) {
  const normalizedBudget = normalizeServiceBudget(dataset.service_budget);
  
  // Debug: Zeige Status für Tim Gubbels beim Laden
  if (dataset.order_id === "LAU-1995514" || (dataset.kunde && dataset.kunde.includes("Tim Gubbels"))) {
    console.log(`[datasetToContract] ${dataset.order_id} (${dataset.kunde}): Status="${dataset.status}", ServiceStatus="${dataset.service_status}"`);
  }
  
  // Parse Vorname und Nachname aus Kunde-Feld falls vorhanden
  // WICHTIG: Backend hat keine separaten Felder für Vorname/Nachname
  // Sie werden nur im kunde-Feld gespeichert, müssen also geparst werden
  let Vorname = "";
  let Nachname = "";
  if (dataset.kunde) {
    const kundeStr = String(dataset.kunde || "").trim();
    // Versuche Vorname und Nachname zu trennen (erster Teil = Vorname, Rest = Nachname)
    const nameParts = kundeStr.split(/\s+/).filter(p => p.length > 0);
    if (nameParts.length >= 2) {
      Vorname = nameParts[0];
      Nachname = nameParts.slice(1).join(" ");
    } else if (nameParts.length === 1) {
      // Nur ein Name vorhanden - könnte Vorname oder Nachname sein
      // Versuche zu erraten: Wenn es wie ein Nachname aussieht (Großbuchstaben), ist es Nachname
      if (nameParts[0] === nameParts[0].toUpperCase() && nameParts[0].length > 3) {
        Nachname = nameParts[0];
      } else {
        Vorname = nameParts[0];
      }
    }
  }
  
  return {
    _datasetId: dataset.id, // Backend-ID für Updates speichern
    OrderID: dataset.order_id || `ID-${dataset.id}`,
    Kundennummer: dataset.kundennummer || "",
    Kunde: dataset.kunde || "",
    Vorname: Vorname || "",
    Nachname: Nachname || "",
    Unternehmen: dataset.unternehmen || "",
    Telefon: dataset.telefon || "",
    Email: dataset.email || "",
    Ort: dataset.ort || "",
    PLZ: dataset.plz || "",
    Start: dataset.start || "",
    Ende: dataset.ende || "",
    Leasingrate: dataset.leasingrate || 0,
    Anbieter: dataset.anbieter || "",
    Produkt: dataset.produkt || "",
    Marke: dataset.marke || "",
    Fahrradtyp: dataset.fahrradtyp || "",
    Rahmennummer: dataset.rahmennummer || "",
    ServiceTermin: dataset.service_termin || "",
    GeschätzterAufwand: dataset.geschaetzter_aufwand || "",
    GeschätzteKosten: dataset.geschaetzte_kosten || "",
    ServiceBudget: normalizedBudget.display,
    ServiceStatus: dataset.service_status || "Nicht kontaktiert",
    // ServiceInformationen: dataset.service_informationen || "", // Vorübergehend entfernt
    LetzteInspektion: dataset.letzte_inspektion || "",
    BeratungsterminDatum: dataset.beratungstermin_datum || "",
    BeratungsterminErinnerung: dataset.beratungstermin_erinnerung || "",
    Status: dataset.status || "Nicht kontaktiert",
    Mitarbeiter: dataset.mitarbeiter || "",
    Notizen: dataset.notizen || "",
    Historie: dataset.historie || [],
    FollowUpDate: dataset.follow_up_date || "",
  };
}

// Konvertiert Frontend-Verträge in Backend-Datasets
function contractToDataset(contract) {
  const normalizedBudget = normalizeServiceBudget(contract.ServiceBudget);
  
  // Stelle sicher, dass Kunde gesetzt ist (aus Vorname + Nachname falls nötig)
  const kunde = contract.Kunde || (contract.Vorname && contract.Nachname ? `${contract.Vorname} ${contract.Nachname}`.trim() : "");
  
  // WICHTIG: Für JobRad MUSS ServiceBudget IMMER gesetzt werden (auch wenn "Kein Service-Paket")
  // Andere Anbieter haben kein Service-Paket, daher nur für JobRad setzen
  const isJobRad = contract.Anbieter && contract.Anbieter.toLowerCase().includes("jobrad");
  let serviceBudgetValue = null;
  
  if (isJobRad) {
    // Für JobRad: ServiceBudget IMMER setzen (auch wenn "Kein Service-Paket")
    // "Kein Service-Paket" → null, sonst den normalisierten Wert
    serviceBudgetValue = normalizedBudget.type === "none" 
      ? null  // "Kein Service-Paket" → null
      : normalizedBudget.display;  // Aktueller Wert aus Excel (z.B. "3/3", "500 €")
  } else {
    // Für andere Anbieter: ServiceBudget nur setzen wenn vorhanden
    serviceBudgetValue = normalizedBudget.type === "none" 
      ? null  // Kein Service-Paket für andere Anbieter
      : normalizedBudget.display;
  }
  
  const dataset = {
    order_id: contract.OrderID,
    kundennummer: contract.Kundennummer,
    kunde: kunde,
    unternehmen: contract.Unternehmen,
    // WICHTIG: Telefon explizit setzen, auch wenn leer (für Updates)
    telefon: contract.Telefon ? contract.Telefon.trim() : (contract.Telefon === null ? null : ""),
    email: contract.Email,
    ort: contract.Ort,
    plz: contract.PLZ,
    start: contract.Start,
    ende: contract.Ende,
    leasingrate: contract.Leasingrate,
    anbieter: contract.Anbieter,
    produkt: contract.Produkt,
    marke: contract.Marke,
    fahrradtyp: contract.Fahrradtyp,
    rahmennummer: (contract.Rahmennummer && typeof contract.Rahmennummer === 'string' && contract.Rahmennummer.trim() !== "" && contract.Rahmennummer.trim() !== "#") ? contract.Rahmennummer.trim() : null,
    service_termin: contract.ServiceTermin,
    geschaetzter_aufwand: contract.GeschätzterAufwand,
    geschaetzte_kosten: contract.GeschätzteKosten,
    // WICHTIG: ServiceBudget MUSS IMMER beim Import aktualisiert werden (besonders für JobRad)
    // Für JobRad wird es IMMER gesetzt (auch wenn null/"Kein Service-Paket")
    service_budget: serviceBudgetValue,
    letzte_inspektion: contract.LetzteInspektion,
    service_status: contract.ServiceStatus !== undefined && contract.ServiceStatus !== null 
      ? contract.ServiceStatus 
      : "Nicht kontaktiert",
    // service_informationen: contract.ServiceInformationen !== undefined && contract.ServiceInformationen !== null
    //   ? contract.ServiceInformationen
    //   : undefined, // Vorübergehend entfernt
    beratungstermin_datum: contract.BeratungsterminDatum,
    beratungstermin_erinnerung: contract.BeratungsterminErinnerung,
    status: contract.Status,
    mitarbeiter: contract.Mitarbeiter,
    notizen: contract.Notizen,
    historie: contract.Historie,
    follow_up_date: contract.FollowUpDate,
  };
  
  // Debug: Logge ServiceBudget für JobRad
  if (isJobRad) {
    console.log(`[contractToDataset] JobRad ${contract.OrderID}: ServiceBudget = "${contract.ServiceBudget}" → "${serviceBudgetValue}" (normalized: ${normalizedBudget.display}, type: ${normalizedBudget.type})`);
  }
  
  // Debug: Logge ServiceStatus wenn gesetzt
  if (contract.ServiceStatus) {
    console.log(`[contractToDataset] ServiceStatus für ${contract.OrderID}: "${contract.ServiceStatus}" → "${dataset.service_status}"`);
  }
  
  return dataset;
}

function randomId(prefix = "ID") {
  return `${prefix}-${Math.random().toString(36).substring(2, 9)}`;
}

// Berechnet die Differenz zwischen zwei Objekten (nur geänderte Felder)
function computeDiff(oldState, newState) {
  if (!oldState) {
    // Wenn kein alter Zustand vorhanden, sende alle Felder
    return newState;
  }
  
  const diff = {};
  const keys = Object.keys(newState);
  
  for (const key of keys) {
    const oldValue = oldState[key];
    const newValue = newState[key];
    
    // Prüfe, ob sich der Wert geändert hat
    // WICHTIG: null und undefined werden als gleich behandelt
    const oldVal = oldValue === undefined ? null : oldValue;
    const newVal = newValue === undefined ? null : newValue;
    
    // Für Arrays/Objekte: Deep-Vergleich mit JSON.stringify (einfach, aber funktioniert)
    if (Array.isArray(oldVal) || Array.isArray(newVal)) {
      if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
        diff[key] = newVal;
      }
    } else if (typeof oldVal === 'object' && typeof newVal === 'object' && oldVal !== null && newVal !== null) {
      if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
        diff[key] = newVal;
      }
    } else if (oldVal !== newVal) {
      diff[key] = newVal;
    }
  }
  
  return diff;
}

function nonEmptyMerge(obj = {}) {
  const out = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== "") out[k] = v;
  });
  return out;
}

export function useData() {
  const [contracts, setContracts] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [settings, setSettings] = useState({});
  
  // Speichere den letzten bekannten Backend-Zustand für jeden Contract (für Diff-Berechnung)
  const lastBackendStateRef = useRef(new Map()); // Map<orderID, backendState>
  
  // Speichere, welche Datasets von uns gelockt sind (um unnötige Lock/Unlock-Operationen zu vermeiden)
  const lockedDatasetsRef = useRef(new Set()); // Set<datasetId>

  // Funktion zum Laden der Verträge (kann von außen aufgerufen werden)
  const loadContracts = async (skipMerge = false) => {
    console.log("🔄 loadContracts: Starte Laden der Verträge vom Backend...");
    const token = api.getToken();
    
    // Wenn eingeloggt, versuche vom Backend zu laden
    if (token) {
      try {
        const datasets = await api.getDatasets();
        if (Array.isArray(datasets) && datasets.length > 0) {
          const convertedContracts = datasets.map(datasetToContract);
          
          // Debug: Prüfe Tim Gubbels beim Laden
          const timGubbelsDataset = datasets.find(d => d.order_id === "LAU-1995514" || (d.kunde && d.kunde.includes("Tim Gubbels")));
          if (timGubbelsDataset) {
            console.log(`[loadContracts] Tim Gubbels gefunden beim Laden:`, {
              order_id: timGubbelsDataset.order_id,
              kunde: timGubbelsDataset.kunde,
              status: timGubbelsDataset.status,
              service_status: timGubbelsDataset.service_status,
              id: timGubbelsDataset.id
            });
          }
          
          // WICHTIG: Bei aktiven Imports nicht überschreiben, sondern mergen
          if (!skipMerge && contracts.length > 0) {
            console.log(`🔀 Merge-Modus: ${contracts.length} lokale + ${convertedContracts.length} Backend-Verträge`);
            
            // Erstelle Map für schnellen Zugriff
            const backendMap = new Map();
            convertedContracts.forEach(c => {
              const key = c.OrderID || c.Rahmennummer || `ID-${c._datasetId}`;
              if (key) backendMap.set(key, c);
            });
            
            // Merge: Backend-Daten haben Priorität, aber behalte lokale Änderungen
            const mergedContracts = [...convertedContracts];
            contracts.forEach(localContract => {
              const key = localContract.OrderID || localContract.Rahmennummer || `ID-${localContract._datasetId}`;
              if (key && !backendMap.has(key)) {
                // Lokaler Vertrag existiert nicht im Backend - behalte ihn temporär
                console.log(`⚠️ Lokaler Vertrag nicht im Backend: ${key}`);
                // mergedContracts.push(localContract); // Optional: behalte lokale Verträge
              }
            });
            
            setContracts(mergedContracts);
            console.log(`✅ Merged ${mergedContracts.length} contracts (${convertedContracts.length} vom Backend)`);
          } else {
            // Normales Laden: Überschreibe komplett
          setContracts(convertedContracts);
            console.log(`✅ Loaded ${convertedContracts.length} contracts from backend`);
          }
          
          // Speichere Backend-Zustand für Diff-Berechnung
          convertedContracts.forEach(contract => {
            if (contract.OrderID) {
              const backendState = contractToDataset(contract);
              lastBackendStateRef.current.set(contract.OrderID, backendState);
            }
          });
          
          // Zähle Anbieter für Debugging
          const currentContracts = skipMerge ? convertedContracts : (contracts.length > 0 ? contracts : convertedContracts);
          const anbieterCounts = {};
          currentContracts.forEach(c => {
            const anbieter = c.Anbieter || "Unbekannt";
            anbieterCounts[anbieter] = (anbieterCounts[anbieter] || 0) + 1;
          });
          
          console.log(`📊 Anbieter-Verteilung:`, anbieterCounts);
          
          // Prüfe speziell auf Bikeleasing/Businessbike - verbesserte Erkennung
          let bikeleasingCount = 0;
          Object.keys(anbieterCounts).forEach(anbieter => {
            const anbieterLower = (anbieter || "").toLowerCase();
            if (anbieterLower.includes("bikeleasing") || 
                anbieterLower.includes("businessbike") ||
                anbieter === "Bikeleasing Service" ||
                anbieter === "Businessbike") {
              bikeleasingCount += anbieterCounts[anbieter];
            }
          });
          if (bikeleasingCount > 0) {
            console.log(`✅ Bikeleasing/Businessbike Datensätze gefunden: ${bikeleasingCount}`);
          } else {
            console.warn(`⚠️ KEINE Bikeleasing/Businessbike Datensätze gefunden!`);
            console.warn(`   Verfügbare Anbieter:`, Object.keys(anbieterCounts));
            console.warn(`   Anbieter-Verteilung:`, anbieterCounts);
          }
          
          return;
        } else {
          console.log("No contracts in backend, checking localStorage");
        }
      } catch (err) {
        console.error("Failed to load contracts from backend:", err);
        // Zeige detaillierte Fehlermeldung
        if (err.message?.includes("nicht erreichbar") || err.message?.includes("Failed to fetch")) {
          console.error("❌ KRITISCH: Backend nicht erreichbar! Bitte prüfen Sie:");
          console.error("1. Backend läuft (START_ALL_ROBUST.bat ausführen)");
          console.error("2. Backend hört auf 0.0.0.0:8000");
          console.error("3. Firewall blockiert Port 8000 nicht");
          console.error("4. Versuchen Sie: http://172.29.32.1:8000/docs im Browser");
        }
        // Bei Fehler: Fallback zu localStorage
      }
    }
    
    if (ENABLE_LOCAL_CACHE) {
      // Fallback: localStorage (nur erlaubt, wenn explizit aktiviert)
      const saved = localStorage.getItem(CONTRACT_STORAGE_KEY);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setContracts(parsed);
            console.log(`Loaded ${parsed.length} contracts from localStorage`);
            return;
          }
        } catch (e) {
          console.error("Failed to parse saved contracts", e);
        }
      }
    } else {
      localStorage.removeItem(CONTRACT_STORAGE_KEY);
    }
    
    // Letzter Fallback: Demo-Verträge (für alle Benutzer)
    const demoContracts = makeDemoContracts();
    console.log(`Creating ${demoContracts.length} demo contracts`);
    setContracts(demoContracts);
  };

  const syncContractsToBackend = async (items = []) => {
    const token = api.getToken();
    if (!token) {
      console.warn("⚠️ Kein Token vorhanden - Backend-Synchronisation übersprungen");
      return;
    }
    if (!Array.isArray(items) || items.length === 0) {
      console.warn("⚠️ Keine Items zum Synchronisieren");
      return;
    }
    
    console.log(`🔄 syncContractsToBackend: Starte Synchronisation von ${items.length} Verträgen...`);

    try {
      const datasets = await api.getDatasets();
      const datasetMap = new Map();
      datasets.forEach((dataset) => {
        const key = getDatasetMatchKey(dataset);
        if (key) {
          datasetMap.set(key, dataset);
        }
      });

      let createdCount = 0;
      let updatedCount = 0;
      let skippedCount = 0;

      for (const contract of items) {
        try {
          const payload = contractToDataset(contract);
          
          // WICHTIG: Für JobRad muss service_budget IMMER im Payload enthalten sein, auch wenn null
          // Das stellt sicher, dass Service-Paket-Daten immer synchronisiert werden
          const isJobRad = contract.Anbieter && contract.Anbieter.toLowerCase().includes("jobrad");
          if (isJobRad && !('service_budget' in payload)) {
            // Stelle sicher, dass service_budget explizit gesetzt ist (auch wenn null)
            const normalizedBudget = normalizeServiceBudget(contract.ServiceBudget);
            payload.service_budget = normalizedBudget.type === "none" 
              ? null 
              : normalizedBudget.display;
          }
          
          // Debug: Zeige ersten Vertrag zur Prüfung
          if (createdCount + updatedCount + skippedCount === 0) {
            console.log("🔍 Erster Vertrag zur Backend-Synchronisation:", {
              OrderID: contract.OrderID,
              Kunde: contract.Kunde,
              Anbieter: contract.Anbieter,
              payload_order_id: payload.order_id,
              payload_anbieter: payload.anbieter,
              payload_service_budget: payload.service_budget
            });
          }
          
          const matchKey =
            getContractMatchKey(contract) ||
            (payload.order_id ? `order_id:${normalizeKeyValue(payload.order_id)}` : null);

          if (!matchKey) {
            console.warn("⚠️ Konnte keinen eindeutigen Schlüssel für Vertrag finden, überspringe:", {
              OrderID: contract.OrderID,
              Rahmennummer: contract.Rahmennummer,
              Email: contract.Email
            });
            skippedCount++;
            continue;
          }

          let existingDataset = datasetMap.get(matchKey);

          if (existingDataset) {
            // Debug: Zeige ServiceBudget vor Update (nur für erste 5 oder Lisa Warken)
            const isDebugCase = payload.order_id === "LAU-4880682" || updatedCount < 5;
            if (isDebugCase) {
              console.log(`🔍 DEBUG Update für ${payload.order_id}:`);
              console.log(`   ServiceBudget im payload:`, payload.service_budget);
              console.log(`   ServiceBudget in DB (vorher):`, existingDataset.service_budget || 'null');
            }
            
            // Existierender Datensatz: Update nur wenn Daten sich geändert haben
            let locked = false;
            try {
              await api.lockDataset(existingDataset.id);
              locked = true;
            } catch (lockErr) {
              if (lockErr.status === 409) {
                console.warn(`⚠️ Datensatz ${payload.order_id || payload.rahmennummer} ist gesperrt, überspringe Update`);
                skippedCount++;
                continue;
              }
              console.error(`✗ Konnte Datensatz ${existingDataset.id} nicht sperren:`, lockErr);
              skippedCount++;
              continue;
            }

            try {
              await api.updateDataset(existingDataset.id, payload);
              updatedCount++;
              
              // Debug: Zeige ServiceBudget nach Update
              if (isDebugCase) {
                console.log(`✅ Update erfolgreich für ${payload.order_id}`);
              }
            } catch (updateErr) {
              console.error(`✗ Update für Datensatz ${existingDataset.id} fehlgeschlagen:`, updateErr);
              skippedCount++;
            } finally {
              if (locked) {
                await api.unlockDataset(existingDataset.id).catch((unlockErr) => {
                  console.error(`✗ Unlock für Datensatz ${existingDataset.id} fehlgeschlagen:`, unlockErr);
                });
              }
            }
          } else {
            // Neuer Datensatz: Erstelle
            try {
              // Debug: Zeige ersten neuen Datensatz
              if (createdCount === 0) {
                console.log("🆕 Erstelle ersten neuen Datensatz:", {
                  order_id: payload.order_id,
                  kunde: payload.kunde,
                  anbieter: payload.anbieter,
                  matchKey: matchKey
                });
              }
              
              const createdDataset = await api.createDataset(payload);
              const createdKey = getDatasetMatchKey(createdDataset);
              if (createdKey) {
                datasetMap.set(createdKey, createdDataset);
              }
              createdCount++;
              
              // Debug: Zeige ersten erfolgreich erstellten Datensatz
              if (createdCount === 1) {
                console.log("✅ Erster Datensatz erfolgreich erstellt:", {
                  id: createdDataset.id,
                  order_id: createdDataset.order_id,
                  anbieter: createdDataset.anbieter
                });
              }
            } catch (createErr) {
              // Prüfe ob es ein UNIQUE constraint Fehler ist (order_id bereits vorhanden)
              const errorMessage = createErr.message || createErr.data?.detail || "";
              const isUniqueError = errorMessage.includes("UNIQUE") || 
                                   errorMessage.includes("unique") || 
                                   errorMessage.includes("already exists") ||
                                   createErr.status === 409 ||
                                   createErr.status === 400;
              
              if (isUniqueError || createErr.status === 409) {
                // Bei 409 Conflict: Versuche Update statt Create
                // OPTIMIERUNG: Extrahiere ID direkt aus Fehlermeldung, um GET-Request zu vermeiden
                let existingDatasetId = null;
                  const errorDetail = createErr.data?.detail || createErr.message || "";
                
                // Versuche ID aus Fehlermeldung zu extrahieren (Backend gibt Format: "Dataset already exists (ID: 123, ...)")
                  const idMatch = errorDetail.match(/(?:ID|id):\s*(\d+)/i) || errorDetail.match(/\(ID:\s*(\d+)\)/i);
                  
                  if (idMatch && idMatch[1]) {
                    const existingId = parseInt(idMatch[1], 10);
                    // OPTIMIERUNG: Prüfe zuerst in datasetMap, bevor wir alle Datensätze holen
                    existingDataset = Array.from(datasetMap.values()).find(d => d.id === existingId);
                    
                    // Nur wenn nicht in Map gefunden, hole alle Datensätze
                    if (!existingDataset) {
                    try {
                      const allDatasets = await api.getDatasets();
                      existingDataset = allDatasets.find(d => d.id === existingId);
                        // Aktualisiere datasetMap für zukünftige Verwendung
                        if (existingDataset) {
                          const key = getDatasetMatchKey(existingDataset);
                          if (key) {
                            datasetMap.set(key, existingDataset);
                          }
                        }
                      if (existingDataset && (createdCount + updatedCount < 5 || (createdCount + updatedCount) % 50 === 0)) {
                        console.log(`   → ID aus Fehlermeldung extrahiert: ${existingId}, OrderID: ${existingDataset.order_id}`);
                      }
                    } catch (fetchErr) {
                      console.warn(`   ⚠️ Konnte Datensatz mit ID ${existingId} nicht laden:`, fetchErr);
                      }
                    }
                  }
                  
                  // Fallback: Suche nach order_id/rahmennummer wenn ID nicht gefunden
                  if (!existingDataset) {
                    // OPTIMIERUNG: Prüfe zuerst in datasetMap
                    const normalizedOrderId = payload.order_id ? String(payload.order_id).trim().toLowerCase() : null;
                    const normalizedRahmennummer = payload.rahmennummer ? String(payload.rahmennummer).trim().toLowerCase() : null;
                    
                    existingDataset = Array.from(datasetMap.values()).find(d => {
                      const dOrderId = d.order_id ? String(d.order_id).trim().toLowerCase() : null;
                      const dRahmennummer = d.rahmennummer ? String(d.rahmennummer).trim().toLowerCase() : null;
                      
                      if (normalizedOrderId && dOrderId === normalizedOrderId) {
                        return true;
                      }
                      if (normalizedRahmennummer && dRahmennummer === normalizedRahmennummer && normalizedRahmennummer !== '') {
                        return true;
                      }
                      return false;
                    });
                    
                    // Nur wenn nicht in Map gefunden, hole alle Datensätze
                    if (!existingDataset) {
                      const allDatasets = await api.getDatasets();
                    
                    existingDataset = allDatasets.find(d => {
                      const dOrderId = d.order_id ? String(d.order_id).trim().toLowerCase() : null;
                      const dRahmennummer = d.rahmennummer ? String(d.rahmennummer).trim().toLowerCase() : null;
                      
                      if (normalizedOrderId && dOrderId === normalizedOrderId) {
                        return true;
                      }
                      if (normalizedRahmennummer && dRahmennummer === normalizedRahmennummer && normalizedRahmennummer !== '') {
                        return true;
                      }
                      return false;
                    });
                      
                      // Aktualisiere datasetMap für zukünftige Verwendung
                      if (existingDataset) {
                        const key = getDatasetMatchKey(existingDataset);
                        if (key) {
                          datasetMap.set(key, existingDataset);
                        }
                      }
                    }
                  }
                  
                  if (existingDataset) {
                    // Reduziere Logging
                    if (createdCount + updatedCount < 5 || (createdCount + updatedCount) % 50 === 0) {
                      console.log(`   → Gefunden: Dataset ID ${existingDataset.id}, OrderID: ${existingDataset.order_id}`);
                    }
                    
                    // Prüfe ob Anbieter unterschiedlich ist
                    if (existingDataset.anbieter && payload.anbieter && 
                        existingDataset.anbieter !== payload.anbieter) {
                      console.warn(`   ⚠️ WICHTIG: OrderID existiert bereits mit anderem Anbieter!`);
                      console.warn(`      Existierend: ${existingDataset.anbieter}, Neu: ${payload.anbieter}`);
                      // Aktualisiere trotzdem, aber behalte wichtige Felder
                    }
                    
                    // Versuche zu locken und zu updaten
                    try {
                      // WICHTIG: Für JobRad muss service_budget IMMER im Payload enthalten sein
                      const isJobRad = payload.anbieter && payload.anbieter.toLowerCase().includes("jobrad");
                      if (isJobRad && !('service_budget' in payload)) {
                        // Stelle sicher, dass service_budget explizit gesetzt ist (auch wenn null)
                        const normalizedBudget = normalizeServiceBudget(contract.ServiceBudget);
                        payload.service_budget = normalizedBudget.type === "none" 
                          ? null 
                          : normalizedBudget.display;
                        console.log(`   🔧 service_budget für JobRad hinzugefügt: "${payload.service_budget}"`);
                      }
                      
                      // Debug: Zeige service_budget vor Update für JobRad
                      if (isJobRad && (updatedCount < 5 || payload.order_id === "LAU-3429550" || payload.order_id === "LAU-3239234")) {
                        console.log(`🔍 DEBUG 409-Update für JobRad ${payload.order_id}:`);
                        console.log(`   service_budget im payload:`, payload.service_budget);
                        console.log(`   service_budget in DB (vorher):`, existingDataset.service_budget || 'null');
                      }
                      
                      await api.lockDataset(existingDataset.id);
                      await api.updateDataset(existingDataset.id, payload);
                      await api.unlockDataset(existingDataset.id);
                      updatedCount++;
                      
                      // Debug: Zeige service_budget nach Update für JobRad
                      if (isJobRad && (updatedCount <= 5 || payload.order_id === "LAU-3429550" || payload.order_id === "LAU-3239234")) {
                        console.log(`✅ Update erfolgreich für JobRad ${payload.order_id}`);
                      }
                      
                      // Reduziere Logging
                      if (updatedCount <= 5 || updatedCount % 50 === 0) {
                        console.log(`   ✅ Datensatz aktualisiert (${updatedCount} aktualisiert)`);
                      }
                      
                      // Aktualisiere datasetMap für weitere Vergleiche
                      const updatedKey = getDatasetMatchKey(existingDataset);
                      if (updatedKey) {
                        datasetMap.set(updatedKey, { ...existingDataset, ...payload });
                      }
                      
                      // WICHTIG: Aktualisiere auch mit der neuen OrderID (falls sich geändert hat)
                      const newOrderIdKey = payload.order_id ? `order_id:${normalizeKeyValue(payload.order_id)}` : null;
                      if (newOrderIdKey && newOrderIdKey !== updatedKey) {
                        datasetMap.set(newOrderIdKey, { ...existingDataset, ...payload });
                      }
                    } catch (updateErr) {
                      console.error(`   ✗ Update fehlgeschlagen:`, updateErr);
                      console.error(`      Fehler-Details:`, updateErr.message, updateErr.status);
                      skippedCount++;
                    }
                  } else {
                    console.error(`   ✗ Datensatz nicht gefunden trotz UNIQUE-Fehler`);
                    console.error(`      Gesuchte OrderID: "${payload.order_id}" (normalisiert: "${normalizedOrderId}")`);
                    console.error(`      Gesuchte Rahmennummer: "${payload.rahmennummer}" (normalisiert: "${normalizedRahmennummer}")`);
                    console.error(`      Verfügbare Datensätze: ${allDatasets.length}`);
                    
                    // Zeige erste 10 OrderIDs zur Debugging
                    if (allDatasets.length > 0) {
                      console.error(`      Erste 10 OrderIDs in DB:`, allDatasets.slice(0, 10).map(d => ({
                        id: d.id,
                        order_id: `"${d.order_id}"`,
                        rahmennummer: `"${d.rahmennummer}"`,
                        anbieter: d.anbieter
                      })));
                      
                      // Suche nach ähnlichen OrderIDs (für Debugging)
                      const similarOrderIds = allDatasets.filter(d => {
                        const dOrderId = d.order_id ? String(d.order_id).trim().toLowerCase() : "";
                        return normalizedOrderId && dOrderId.includes(normalizedOrderId.substring(0, 5));
                      });
                      if (similarOrderIds.length > 0) {
                        console.error(`      Ähnliche OrderIDs gefunden:`, similarOrderIds.slice(0, 5).map(d => ({
                          id: d.id,
                          order_id: `"${d.order_id}"`,
                          anbieter: d.anbieter
                        })));
                      }
                    }
                    
                    // WICHTIG: Versuche NICHT mehr, mit geänderter OrderID zu erstellen
                    // Das führt nur zu doppelten Datensätzen mit derselben rahmennummer
                    // Stattdessen: Skip diesen Datensatz - er existiert bereits
                    console.warn(`   ⚠️ Datensatz existiert bereits (UNIQUE constraint), aber nicht gefunden - überspringe`);
                    console.warn(`   → Möglicherweise Race Condition oder Datensatz wurde zwischenzeitlich gelöscht`);
                  skippedCount++;
                }
              } else {
              console.error(
                `✗ Konnte Datensatz ${payload.order_id || payload.rahmennummer || matchKey} nicht erstellen:`,
                createErr
              );
                console.error("   Payload:", payload);
                console.error("   Fehler-Details:", createErr.message, createErr.status, createErr.data);
              skippedCount++;
              }
            }
          }
        } catch (err) {
          console.error("✗ Fehler beim Vorbereiten eines Vertrags für den Backend-Sync:", err);
          skippedCount++;
        }
      }

      // Zusammenfassung ausgeben
      console.log(`📊 Backend-Synchronisation abgeschlossen: ${createdCount} neu erstellt, ${updatedCount} aktualisiert, ${skippedCount} übersprungen`);
      console.log(`   → Bestehende Datensätze, die nicht in der Excel-Datei sind, bleiben unverändert`);

      if (createdCount === 0 && updatedCount === 0 && skippedCount > 0) {
        console.warn(`⚠️ WICHTIG: Alle ${skippedCount} Datensätze wurden übersprungen!`);
        console.warn(`   Mögliche Ursachen:`);
        console.warn(`   - OrderIDs fehlen oder sind leer`);
        console.warn(`   - Datensätze sind bereits gesperrt`);
        console.warn(`   - Backend-Fehler beim Erstellen/Aktualisieren`);
      }

      // WICHTIG: Warte LÄNGER, damit Backend ALLE Daten verarbeitet hat
      // Bei großen Imports (z.B. 220 Bikeleasing-Verträge) braucht das Backend mehr Zeit
      const waitTime = items.length > 200 ? 10000 : items.length > 100 ? 7000 : 5000;
      console.log(`⏳ Warte ${waitTime}ms, damit Backend alle ${items.length} Daten verarbeitet hat...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
      
      // WICHTIG: Prüfe MEHRMALS, ob Daten wirklich im Backend sind
      // Manchmal braucht das Backend länger, um alle Daten zu committen
      let verificationAttempts = 0;
      const maxAttempts = 5;
      let allDataPersisted = false;
      
      while (verificationAttempts < maxAttempts && !allDataPersisted) {
        verificationAttempts++;
        console.log(`🔍 Verifikation Versuch ${verificationAttempts}/${maxAttempts}...`);
        
        try {
          const verifyDatasets = await api.getDatasets();
          console.log(`   → Backend hat ${verifyDatasets.length} Datensätze`);
          
          // Zähle nach Anbieter
          const anbieterCounts = {};
          verifyDatasets.forEach(d => {
            const anbieter = d.anbieter || "Unbekannt";
            anbieterCounts[anbieter] = (anbieterCounts[anbieter] || 0) + 1;
          });
          console.log(`   → Anbieter-Verteilung:`, anbieterCounts);
          
          // Prüfe ob erwartete Anzahl vorhanden ist - verbesserte Erkennung
          const expectedBikeleasing = items.filter(item => {
            const anbieter = (item.Anbieter || "").toLowerCase();
            return anbieter.includes("bikeleasing") || 
                   anbieter.includes("businessbike") ||
                   item.Anbieter === "Bikeleasing Service" ||
                   item.Anbieter === "Businessbike";
          }).length;
          
          // Verbesserte Zählung der tatsächlichen Bikeleasing-Daten
          let actualBikeleasing = 0;
          Object.keys(anbieterCounts).forEach(anbieter => {
            const anbieterLower = (anbieter || "").toLowerCase();
            if (anbieterLower.includes("bikeleasing") || 
                anbieterLower.includes("businessbike") ||
                anbieter === "Bikeleasing Service" ||
                anbieter === "Businessbike") {
              actualBikeleasing += anbieterCounts[anbieter];
            }
          });
          
          if (expectedBikeleasing > 0) {
            // Wenn Bikeleasing-Daten erwartet werden, prüfe ob sie da sind
            if (actualBikeleasing >= expectedBikeleasing * 0.9) {
              // Mindestens 90% der erwarteten Daten sind da
              console.log(`   ✅ Bikeleasing-Daten vollständig: ${actualBikeleasing}/${expectedBikeleasing}`);
              allDataPersisted = true;
            } else {
              console.log(`   ⏳ Bikeleasing-Daten noch unvollständig: ${actualBikeleasing}/${expectedBikeleasing} - warte weiter...`);
              if (verificationAttempts < maxAttempts) {
                await new Promise(resolve => setTimeout(resolve, 2000)); // Warte 2 Sekunden
              }
            }
          } else {
            // Keine Bikeleasing-Daten erwartet, prüfe ob allgemeine Anzahl stimmt
            const expectedTotal = items.length;
            if (verifyDatasets.length >= expectedTotal * 0.9) {
              console.log(`   ✅ Daten vollständig: ${verifyDatasets.length}/${expectedTotal}`);
              allDataPersisted = true;
            } else {
              console.log(`   ⏳ Daten noch unvollständig: ${verifyDatasets.length}/${expectedTotal} - warte weiter...`);
              if (verificationAttempts < maxAttempts) {
                await new Promise(resolve => setTimeout(resolve, 2000)); // Warte 2 Sekunden
              }
            }
          }
        } catch (verifyErr) {
          console.error(`   ✗ Fehler bei Verifikation Versuch ${verificationAttempts}:`, verifyErr);
          if (verificationAttempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 2000));
          }
        }
      }
      
      // Jetzt neu laden, wenn Daten vorhanden sind
      if (createdCount > 0 || updatedCount > 0) {
        console.log(`🔄 Lade Verträge neu vom Backend nach Synchronisation...`);
        await loadContracts(true); // skipMerge=true: Überschreibe komplett nach Sync
        console.log("✅ Verträge wurden neu geladen");
        
        // Debug: Zeige Anbieter-Verteilung nach Neuladen
        setContracts((currentContracts) => {
          const anbieterCountsAfter = {};
          currentContracts.forEach(c => {
            const anbieter = c.Anbieter || "Unbekannt";
            anbieterCountsAfter[anbieter] = (anbieterCountsAfter[anbieter] || 0) + 1;
          });
          console.log("📊 Anbieter-Verteilung nach Neuladen:", anbieterCountsAfter);
          console.log(`📊 Gesamt-Verträge: ${currentContracts.length}`);
          return currentContracts; // Keine Änderung, nur lesen
        });
      } else {
        console.warn(`⚠️ Keine neuen/aktualisierten Datensätze - überspringe loadContracts`);
      }
    } catch (err) {
      console.error("✗ Sync der importierten Verträge mit dem Backend fehlgeschlagen:", err);
      console.error("   Fehler-Details:", err.message, err.stack);
    }
  };

  // --- CONTRACTS ---
  // Initial Load - Versuche vom Backend zu laden, sonst localStorage oder Demo
  useEffect(() => {
    loadContracts();
  }, []);

  // Autosave
  useEffect(() => {
    if (!ENABLE_LOCAL_CACHE) return;
    if (contracts.length > 0) {
      localStorage.setItem(CONTRACT_STORAGE_KEY, JSON.stringify(contracts));
    }
  }, [contracts]);

  const updateContract = (orderID, patch, skipLocalUpdate = false) => {
    // Lokale Aktualisierung (sofort) - nur wenn nicht explizit übersprungen
    if (!skipLocalUpdate) {
      setContracts((prev) =>
        prev.map((c) => (c.OrderID === orderID ? { ...c, ...patch } : c))
      );
    }

    // Backend-Synchronisation im Hintergrund (nicht-blockierend)
    const syncToBackend = async () => {
      const token = api.getToken();
      if (!token) {
        console.log(`No token - skipping backend sync for ${orderID}`);
        return;
      }

      // Warte länger, damit der State-Update sicher durchgelaufen ist
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Hole den NEUESTEN Contract aus dem State
      let contract = null;
      setContracts((currentContracts) => {
        contract = currentContracts.find((c) => c.OrderID === orderID);
        return currentContracts; // Keine Änderung, nur lesen
      });
      
      if (!contract) {
        console.error(`Contract mit OrderID ${orderID} nicht im State gefunden`);
        return;
      }

      // WICHTIG: Merge patch mit dem Contract, um sicherzustellen, dass ALLE Updates enthalten sind
      // Der patch sollte den neuesten Stand haben (z.B. Status), auch wenn contract noch alt ist
      const updatedContract = { ...contract, ...patch };
      
      // Berechne Diff: Nur geänderte Felder senden
      const fullDatasetData = contractToDataset(updatedContract);
      const lastBackendState = lastBackendStateRef.current.get(orderID);
      const changedFields = computeDiff(lastBackendState, fullDatasetData);
      
      // Wenn keine Änderungen, kein Update nötig
      if (Object.keys(changedFields).length === 0) {
        console.log(`⏭️ Keine Änderungen für ${orderID} - überspringe Backend-Update`);
        return;
      }
      
      console.log(`📊 Diff für ${orderID}: ${Object.keys(changedFields).length} geänderte Felder:`, Object.keys(changedFields));
      
      // Debug-Logging für Status-Updates
      if (patch.Status) {
        console.log(`[Backend-Sync] Status-Update für ${orderID}: "${contract.Status}" → "${patch.Status}"`);
      }
      if (patch.ServiceStatus !== undefined) {
        console.log(`[Backend-Sync] ServiceStatus-Update für ${orderID}: "${contract.ServiceStatus || 'Nicht gesetzt'}" → "${patch.ServiceStatus}"`);
        console.log(`[Backend-Sync] updatedContract.ServiceStatus: "${updatedContract.ServiceStatus}"`);
      }
      
      // Debug: Speziell für Tim Gubbels
      if (orderID === "LAU-1995514" || (contract.Kunde && contract.Kunde.includes("Tim Gubbels"))) {
        console.log(`[Backend-Sync] Tim Gubbels ${orderID}: Status-Update wird gesendet:`, {
          alterStatus: lastBackendState?.status,
          neuerStatus: fullDatasetData.status,
          changedFields: changedFields,
          patch: patch
        });
      }

      let datasetId = updatedContract._datasetId;
      
      // Wenn keine dataset_id vorhanden, versuche über order_id zu finden
      if (!datasetId) {
        try {
          const allDatasets = await api.getDatasets();
          const matchingDataset = allDatasets.find((d) => d.order_id === orderID);
          if (matchingDataset) {
            datasetId = matchingDataset.id;
            // Aktualisiere lokalen Contract mit dataset_id
            setContracts((prev) =>
              prev.map((c) => 
                c.OrderID === orderID 
                  ? { ...c, ...patch, _datasetId: matchingDataset.id }
                  : c
              )
            );
          } else {
            return; // Keine dataset_id gefunden, Update nur lokal
          }
        } catch (err) {
          console.error(`✗ Failed to find dataset for contract ${orderID}:`, err);
          return;
        }
      }

      // Backend-Update durchführen
      if (datasetId) {
        try {
          const isAlreadyLocked = lockedDatasetsRef.current.has(datasetId);
          
          // Update durchführen (Lock sollte bereits vom Drawer gesetzt sein)
          // Wenn kein Lock vorhanden, versuche zu locken (für Updates außerhalb des Drawers)
          // WICHTIG: Sende nur geänderte Felder (changedFields)
          try {
            await api.updateDataset(datasetId, changedFields);
            console.log(`✓ Contract ${orderID} synced to backend (${Object.keys(changedFields).length} Felder)`);
            
            // Aktualisiere letzten Backend-Zustand nach erfolgreichem Update
            lastBackendStateRef.current.set(orderID, fullDatasetData);
          } catch (updateErr) {
            if (updateErr.status === 403) {
              // Dataset ist nicht gelockt oder von anderem User gesperrt
              // Versuche zu locken und erneut zu updaten (nur wenn noch nicht gelockt)
              if (!isAlreadyLocked) {
              try {
                await api.lockDataset(datasetId);
                  lockedDatasetsRef.current.add(datasetId);
                  await api.updateDataset(datasetId, changedFields);
                  console.log(`✓ Contract ${orderID} synced to backend (after lock, ${Object.keys(changedFields).length} Felder)`);
                  
                  // Aktualisiere letzten Backend-Zustand nach erfolgreichem Update
                  lastBackendStateRef.current.set(orderID, fullDatasetData);
                  
                // Unlock nach Update (nur wenn wir das Lock hier erworben haben)
                await api.unlockDataset(datasetId);
                  lockedDatasetsRef.current.delete(datasetId);
              } catch (lockErr) {
                if (lockErr.status === 409) {
                  console.error(`✗ Contract ${orderID} cannot be updated: Dataset is locked by another user`);
                } else {
                  throw lockErr;
                }
                }
              } else {
                console.error(`✗ Contract ${orderID} cannot be updated: Dataset lock status mismatch`);
              }
            } else {
              throw updateErr;
            }
          }
        } catch (err) {
          console.error(`✗ Failed to sync contract ${orderID} to backend:`, err);
          // Fehler wird geloggt, aber lokale Änderung bleibt bestehen
        }
      }
    };

    // Starte Backend-Synchronisation im Hintergrund
    syncToBackend().catch(err => {
      console.error(`Background sync error for contract ${orderID}:`, err);
    });
  };

  const addHistoryEntry = (orderID, user, status, note = "") => {
    setContracts((prev) =>
      prev.map((c) => {
        if (c.OrderID === orderID) {
          const newEntry = {
            ts: new Date().toISOString(),
            user: user || "System",
            status,
            note,
          };
          return {
            ...c,
            Historie: [newEntry, ...(c.Historie || [])],
          };
        }
        return c;
      })
    );
  };

  const setStatusAndAssignee = (orderID, statusKey, currentUser) => {
    const contract = contracts.find((c) => c.OrderID === orderID);
    if (!contract) {
      console.error(`Contract mit OrderID ${orderID} nicht gefunden`);
      return;
    }

    const oldStatus = contract.Status || "Nicht kontaktiert";
    
    // Debug: Zeige Status-Update (besonders für Tim Gubbels)
    if (orderID === "LAU-1995514" || (contract.Kunde && contract.Kunde.includes("Tim Gubbels"))) {
      console.log(`[Status-Update] ${orderID} (${contract.Kunde}): "${oldStatus}" → "${statusKey}"`);
    }
    
    // Nur Mitarbeiter zuweisen, wenn noch keiner gesetzt ist UND currentUser vorhanden ist
    // Verhindert automatische Zuweisung zu falschen Mitarbeitern
    const updateData = { Status: statusKey };
    if (!contract.Mitarbeiter && currentUser) {
      updateData.Mitarbeiter = currentUser;
    }

    if (isInProgress(statusKey)) {
      const followUpDate = new Date();
      followUpDate.setDate(followUpDate.getDate() + FOLLOW_UP_INTERVAL_DAYS);
      updateData.FollowUpDate = followUpDate.toISOString().split('T')[0]; // Nur Datum, keine Uhrzeit
    } else if (contract.FollowUpDate) {
      updateData.FollowUpDate = "";
    }
    
    let note = oldStatus === statusKey ? `Status: ${statusKey}` : `Status geändert von "${oldStatus}" zu "${statusKey}"`;
    
    if (updateData.FollowUpDate) {
      const followUpDate = new Date(updateData.FollowUpDate);
      note += ` | Wiedervorlage am ${followUpDate.toLocaleDateString("de-DE")}`;
    }
    
    // Historie-Eintrag ZUERST hinzufügen (synchron), dann Status updaten
    // Dies stellt sicher, dass die Historie immer mit dem Status-Update zusammen aktualisiert wird
    setContracts((prev) =>
      prev.map((c) => {
        if (c.OrderID === orderID) {
          const newEntry = {
            ts: new Date().toISOString(),
            user: currentUser || contract.Mitarbeiter || "System",
            status: statusKey,
            note: note,
          };
          return {
            ...c,
            ...updateData,
            Historie: [newEntry, ...(c.Historie || [])],
          };
        }
        return c;
      })
    );
    
    // Dann Backend-Sync (der lokale State ist bereits aktualisiert, skipLocalUpdate = true)
    updateContract(orderID, updateData, true);
  };

  const setServiceStatus = (orderID, statusKey, currentUser) => {
    const contract = contracts.find((c) => c.OrderID === orderID);
    if (!contract) {
      console.error(`Contract mit OrderID ${orderID} nicht gefunden`);
      return;
    }

    const oldServiceStatus = contract.ServiceStatus || "Nicht kontaktiert";
    const note = `Service-Status geändert von "${oldServiceStatus}" zu "${statusKey}"`;
    
    // Bestimme den normalen Status basierend auf dem Service-Status
    // WICHTIG: Setze Status NICHT automatisch auf "In Bearbeitung"
    // Nur wenn Service-Status "Abgeschlossen" ist, setze auch den normalen Status auf "Abgeschlossen"
    let newStatus = contract.Status;
    if (statusKey === "Abgeschlossen") {
      // Wenn Service-Status "Abgeschlossen" ist, setze auch den normalen Status auf "Abgeschlossen"
      newStatus = "Abgeschlossen";
      }
    // Ansonsten: Status bleibt unverändert (nicht automatisch auf "In Bearbeitung" setzen)
    
    // Aktualisiere lokalen State
    setContracts((prev) =>
      prev.map((c) => {
        if (c.OrderID === orderID) {
          const newEntry = {
            ts: new Date().toISOString(),
            user: currentUser || "Service",
            status: statusKey,
            note,
          };
          return {
            ...c,
            ServiceStatus: statusKey,
            Status: newStatus, // Aktualisiere auch den normalen Status
            Historie: [newEntry, ...(c.Historie || [])],
          };
        }
        return c;
      })
    );
    
    // Backend-Update direkt durchführen (nicht über updateContract, da wir den State bereits aktualisiert haben)
    const syncServiceStatusToBackend = async () => {
      const token = api.getToken();
      if (!token) {
        console.log(`No token - skipping backend sync for ServiceStatus ${orderID}`);
        return;
      }

      // Warte kurz, damit der State-Update durchgelaufen ist
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Hole den NEUESTEN Contract aus dem State
      let updatedContract = null;
      setContracts((currentContracts) => {
        updatedContract = currentContracts.find((c) => c.OrderID === orderID);
        return currentContracts; // Keine Änderung, nur lesen
      });
      
      if (!updatedContract) {
        console.error(`Contract mit OrderID ${orderID} nicht im State gefunden`);
        return;
      }

      // Stelle sicher, dass ServiceStatus gesetzt ist
      if (updatedContract.ServiceStatus !== statusKey) {
        console.warn(`ServiceStatus mismatch: erwartet "${statusKey}", gefunden "${updatedContract.ServiceStatus}"`);
        updatedContract = { ...updatedContract, ServiceStatus: statusKey };
      }
      
      // Bestimme den normalen Status basierend auf dem Service-Status
      // WICHTIG: Setze Status NICHT automatisch auf "In Bearbeitung"
      // Nur wenn Service-Status "Abgeschlossen" ist, setze auch den normalen Status auf "Abgeschlossen"
      let newStatus = updatedContract.Status;
      if (statusKey === "Abgeschlossen") {
        // Wenn Service-Status "Abgeschlossen" ist, setze auch den normalen Status auf "Abgeschlossen"
        newStatus = "Abgeschlossen";
        }
      // Ansonsten: Status bleibt unverändert (nicht automatisch auf "In Bearbeitung" setzen)
      
      // Stelle sicher, dass Status auch aktualisiert wird
      if (updatedContract.Status !== newStatus) {
        updatedContract = { ...updatedContract, Status: newStatus };
      }

      console.log(`[ServiceStatus-Sync] Update für ${orderID}: "${oldServiceStatus}" → "${statusKey}", Status: "${updatedContract.Status}"`);

      let datasetId = updatedContract._datasetId;
      
      // Wenn keine dataset_id vorhanden, versuche über order_id zu finden
      if (!datasetId) {
        try {
          const allDatasets = await api.getDatasets();
          const matchingDataset = allDatasets.find((d) => d.order_id === orderID);
          if (matchingDataset) {
            datasetId = matchingDataset.id;
            // Aktualisiere lokalen Contract mit dataset_id
            setContracts((prev) =>
              prev.map((c) => 
                c.OrderID === orderID 
                  ? { ...c, ServiceStatus: statusKey, _datasetId: matchingDataset.id }
                  : c
              )
            );
          } else {
            console.error(`Keine dataset_id gefunden für Contract ${orderID}`);
            return;
          }
        } catch (err) {
          console.error(`✗ Failed to find dataset for contract ${orderID}:`, err);
          return;
        }
      }

      // Backend-Update durchführen
      if (datasetId) {
        try {
          // Versuche zu locken (falls nicht bereits gelockt)
          let wasLocked = false;
          let lockError = null;
          let alreadyLockedByMe = false;
          
          try {
            await api.lockDataset(datasetId);
            wasLocked = true;
            console.log(`[ServiceStatus-Sync] Dataset ${datasetId} erfolgreich gelockt`);
          } catch (lockErr) {
            lockError = lockErr;
            if (lockErr.status === 409) {
              // Bereits gesperrt - könnte von uns oder von anderem User sein
              // Versuche trotzdem zu updaten - wenn es von uns ist, funktioniert es
              // Wenn es von anderem User ist, wird das Update fehlschlagen (403)
              console.warn(`Dataset ${datasetId} bereits gesperrt - versuche Update trotzdem`);
              alreadyLockedByMe = true; // Vermutlich von uns (durch Drawer)
            } else {
              console.error(`[ServiceStatus-Sync] Lock-Fehler:`, lockErr);
              throw lockErr;
            }
          }

          // Erstelle Dataset-Payload mit explizitem service_status und status
          const datasetData = {
            service_status: statusKey,
            status: updatedContract.Status, // Aktualisiere auch den normalen Status
            historie: updatedContract.Historie || [],
          };
          
          console.log(`[ServiceStatus-Sync] Sende Update für ${orderID} (datasetId: ${datasetId}):`, datasetData);
          
          try {
            await api.updateDataset(datasetId, datasetData);
            console.log(`✓ ServiceStatus ${orderID} synced to backend: "${statusKey}"`);
            
            // Aktualisiere letzten Backend-Zustand nach erfolgreichem Update
            // Erstelle vollständigen Contract für Backend-State
            const fullContract = {
              ...updatedContract,
              ServiceStatus: statusKey,
              Status: newStatus,
            };
            const fullBackendState = contractToDataset(fullContract);
            // Merge nur die geänderten Felder in den letzten Zustand
            const lastState = lastBackendStateRef.current.get(orderID) || {};
            lastBackendStateRef.current.set(orderID, { ...lastState, ...datasetData });
            
            // WICHTIG: Stelle sicher, dass der lokale State auch nach dem Backend-Update korrekt ist
            // Lade den Contract nochmal aus dem State und aktualisiere ihn, falls nötig
            setContracts((currentContracts) => {
              return currentContracts.map((c) => {
                if (c.OrderID === orderID) {
                  // Stelle sicher, dass ServiceStatus und Status korrekt sind
                  const updated = {
                    ...c,
                    ServiceStatus: statusKey,
                    Status: newStatus,
                  };
                  // Stelle sicher, dass Historie auch aktualisiert ist
                  if (updated.Historie && updated.Historie.length > 0) {
                    const latestEntry = updated.Historie[0];
                    if (latestEntry.status !== statusKey) {
                      // Historie-Eintrag aktualisieren, falls nötig
                      updated.Historie = [
                        {
                          ts: new Date().toISOString(),
                          user: currentUser || "Service",
                          status: statusKey,
                          note: `Service-Status geändert von "${oldServiceStatus}" zu "${statusKey}"`,
                        },
                        ...updated.Historie.slice(1),
                      ];
                    }
                  }
                  console.log(`[ServiceStatus-Sync] Lokaler State aktualisiert für ${orderID}: ServiceStatus="${updated.ServiceStatus}", Status="${updated.Status}"`);
                  return updated;
                }
                return c;
              });
            });
          } catch (updateErr) {
            console.error(`✗ Update-Fehler für ServiceStatus ${orderID}:`, updateErr);
            if (updateErr.status === 403) {
              console.error(`Dataset muss von dir gelockt sein, bevor es aktualisiert werden kann.`);
            }
            throw updateErr;
          }
          
          // Unlock nur wenn wir das Lock hier erworben haben (nicht wenn es bereits gelockt war)
          if (wasLocked && !alreadyLockedByMe) {
            try {
              await api.unlockDataset(datasetId);
              console.log(`[ServiceStatus-Sync] Dataset ${datasetId} erfolgreich entlockt`);
            } catch (unlockErr) {
              console.error(`✗ Unlock für Datensatz ${datasetId} fehlgeschlagen:`, unlockErr);
            }
          } else if (alreadyLockedByMe) {
            console.log(`[ServiceStatus-Sync] Dataset ${datasetId} bleibt gelockt (wurde bereits vorher gelockt)`);
          }
        } catch (err) {
          console.error(`✗ Failed to sync ServiceStatus ${orderID} to backend:`, err);
          console.error(`Error details:`, err.status, err.data, err.message);
          // Status bleibt im lokalen State, wird beim nächsten Mal synchronisiert
        }
      }
    };

    // Starte Backend-Synchronisation im Hintergrund
    syncServiceStatusToBackend().catch(err => {
      console.error(`Background ServiceStatus sync error for contract ${orderID}:`, err);
    });
  };

  const bulkUpdateStatusAndAssignee = (orderIDs, updateValue, updateField) => {
    setContracts((prev) =>
      prev.map((c) => {
        if (orderIDs.includes(c.OrderID)) {
          const patch = { [updateField]: updateValue };
          const newHistory = {
            ts: new Date().toISOString(),
            user: "Massenaktion",
            status: `Bulk-Update: ${updateField} auf ${updateValue}`,
            note: `Status und Mitarbeiter per Massenaktion gesetzt.`,
          };
          return {
            ...c,
            ...patch,
            Historie: [newHistory, ...(c.Historie || [])],
          };
        }
        return c;
      })
    );
  };

  // Funktion zum Zurücksetzen aller Verträge mit "In Bearbeitung", die nicht wirklich bearbeitet werden
  const resetInProgressStatus = async (resetAll = false) => {
    console.log("🔄 Starte Zurücksetzen von 'In Bearbeitung' Verträgen...");
    
    const token = api.getToken();
    if (!token) {
      console.error("Kein Token vorhanden - kann nicht zurücksetzen");
      return { success: false, error: "Nicht eingeloggt" };
    }

    try {
      // Lade alle Verträge vom Backend
      const datasets = await api.getDatasets();
      const contractsToReset = [];
      
      for (const dataset of datasets) {
        // Nur Verträge mit Status "In Bearbeitung"
        if (dataset.status !== "In Bearbeitung") {
          continue;
        }

        // Wenn resetAll = true, setze ALLE zurück (ohne Prüfung)
        if (resetAll) {
          contractsToReset.push({
            id: dataset.id,
            order_id: dataset.order_id,
            rahmennummer: dataset.rahmennummer,
          });
          continue;
        }

        // Prüfe, ob der Vertrag wirklich bearbeitet werden sollte:
        // WICHTIG: Nur sehr strenge Kriterien - Verträge werden NUR behalten wenn sie:
        // 1. Einen aktiven ServiceStatus haben (außer "Nicht kontaktiert" und "Abgeschlossen")
        const hasActiveServiceStatus = dataset.service_status && 
          dataset.service_status !== "Nicht kontaktiert" && 
          dataset.service_status !== "Abgeschlossen" &&
          dataset.service_status !== "";
        
        // 2. Einen Beratungstermin haben (ZUKUNFTIG, nicht vergangen)
        const hasFutureBeratungstermin = dataset.beratungstermin_datum && 
          dataset.beratungstermin_datum.trim() !== "" &&
          new Date(dataset.beratungstermin_datum) >= new Date();
        
        // 3. Einen Service-Termin haben (ZUKUNFTIG, nicht vergangen)
        const hasFutureServiceTermin = dataset.service_termin && 
          dataset.service_termin.trim() !== "" &&
          new Date(dataset.service_termin) >= new Date();
        
        // 4. Hat eine Historie mit MANUELLEN Einträgen (nicht automatische Statusänderungen)
        // Prüfe, ob es Einträge gibt, die NICHT automatisch sind
        const hasManualHistory = dataset.historie && dataset.historie.length > 0 &&
          dataset.historie.some(h => {
            const note = (h.note || "").toLowerCase();
            const status = (h.status || "").toLowerCase();
            // Ignoriere automatische Statusänderungen
            const isAutomatic = note.includes("automatisch") || 
                               note.includes("status automatisch") ||
                               note.includes("nach speichern") ||
                               note.includes("automatisch zurückgesetzt") ||
                               status === "in bearbeitung" && note.includes("status geändert");
            return !isAutomatic;
          });
        
        // 5. Hat einen Mitarbeiter zugewiesen UND eine echte Historie
        const hasAssigneeAndHistory = dataset.mitarbeiter && 
          dataset.mitarbeiter.trim() !== "" &&
          hasManualHistory;
        
        // WICHTIG: Vertrag wird NUR behalten wenn mindestens EINE dieser Bedingungen erfüllt ist:
        // - Aktiver ServiceStatus ODER
        // - Zukünftiger Beratungstermin ODER
        // - Zukünftiger Service-Termin ODER
        // - Mitarbeiter zugewiesen UND echte Historie
        const shouldKeep = hasActiveServiceStatus || 
                          hasFutureBeratungstermin || 
                          hasFutureServiceTermin || 
                          hasAssigneeAndHistory;
        
        // Wenn keine dieser Bedingungen erfüllt ist, zurücksetzen
        if (!shouldKeep) {
          contractsToReset.push({
            id: dataset.id,
            order_id: dataset.order_id,
            rahmennummer: dataset.rahmennummer,
          });
        }
      }

      console.log(`📊 Gefunden: ${contractsToReset.length} Verträge zum Zurücksetzen von ${datasets.filter(d => d.status === "In Bearbeitung").length} "In Bearbeitung" Verträgen`);

      // Setze alle gefundenen Verträge zurück
      let successCount = 0;
      let errorCount = 0;

      for (const contract of contractsToReset) {
        try {
          // Lock Dataset
          await api.lockDataset(contract.id);
          
          // Update auf "Nicht kontaktiert"
          const updateData = {
            status: "Nicht kontaktiert",
            historie: [
              {
                ts: new Date().toISOString(),
                user: "System",
                status: "Nicht kontaktiert",
                note: "Status automatisch zurückgesetzt von 'In Bearbeitung' (keine aktive Bearbeitung erkannt)",
              },
              ...(datasets.find(d => d.id === contract.id)?.historie || []),
            ],
          };
          
          await api.updateDataset(contract.id, updateData);
          await api.unlockDataset(contract.id);
          successCount++;
          
          // Aktualisiere lokalen State
          setContracts((prev) =>
            prev.map((c) => {
              if (c.OrderID === contract.order_id || c._datasetId === contract.id) {
                return {
                  ...c,
                  Status: "Nicht kontaktiert",
                  Historie: [
                    {
                      ts: new Date().toISOString(),
                      user: "System",
                      status: "Nicht kontaktiert",
                      note: "Status automatisch zurückgesetzt von 'In Bearbeitung' (keine aktive Bearbeitung erkannt)",
                    },
                    ...(c.Historie || []),
                  ],
                };
              }
              return c;
            })
          );
        } catch (err) {
          console.error(`Fehler beim Zurücksetzen von ${contract.order_id}:`, err);
          errorCount++;
        }
      }

      console.log(`✅ Zurücksetzen abgeschlossen: ${successCount} erfolgreich, ${errorCount} Fehler`);
      
      // Lade Verträge neu
      await loadContracts(true);
      
      return {
        success: true,
        resetCount: successCount,
        errorCount: errorCount,
        totalFound: contractsToReset.length,
      };
    } catch (err) {
      console.error("Fehler beim Zurücksetzen:", err);
      return { success: false, error: err.message };
    }
  };

  const bulkUpsert = async (incoming, { matchKeys = DEFAULT_MATCH_KEYS } = {}) => {
    if (!Array.isArray(incoming) || incoming.length === 0) return;
    setContracts((prev) => {
      // Bei großen Imports (>100) verwende weniger aggressive Matching-Strategie
      const isLargeImport = incoming.length > 100;
      
      const keyOf = (o, index) => {
        // Versuche zuerst OrderID, dann Rahmennummer, dann Email
        for (const k of matchKeys) {
          const val = o?.[k];
          if (val && String(val).trim() !== "") {
            return `${k}:${String(val).trim().toLowerCase()}`;
        }
        }
        
        // Bei großen Imports: Wenn keine eindeutigen Keys vorhanden, erstelle eine eindeutige ID
        // Dies verhindert, dass viele Verträge als Duplikate erkannt werden
        if (isLargeImport) {
          // Verwende mehrere Felder + Index für Eindeutigkeit
          const uniqueFields = [
            o?.Kunde || '',
            o?.Ort || '',
            o?.PLZ || '',
            o?.Telefon || '',
            o?.Email || '',
            o?.Start || '',
            o?.Ende || '',
            index // Index macht jeden Vertrag eindeutig
          ].filter(Boolean).join('|').toLowerCase();
          return `unique:${uniqueFields}`;
        }
        
        // Bei kleinen Imports: Verwende Fallback-Strategie
        const uniqueFields = [
          o?.Kunde || '',
          o?.Ort || '',
          o?.PLZ || '',
          o?.Telefon || '',
          o?.Email || '',
          o?.Start || '',
          o?.Ende || ''
        ].filter(Boolean).join('|').toLowerCase();
        
        if (!uniqueFields) {
          return `new:${index}:${Date.now()}`;
        }
        return `fallback:${uniqueFields}`;
      };
      
      const map = new Map(prev.map((p, idx) => [keyOf(p, idx), p]));
      let added = 0;
      let updated = 0;
      
      for (let i = 0; i < incoming.length; i++) {
        const item = incoming[i];
        const k = keyOf(item, i);
        if (map.has(k)) {
          const base = map.get(k);
          // WICHTIG: Beim Mergen sollten Status, Mitarbeiter, Historie NICHT überschrieben werden,
          // wenn sie in der Excel-Datei leer/fehlend sind (da diese Felder vom Benutzer gesetzt werden)
          const mergedItem = nonEmptyMerge(item);
          
          // WICHTIG: ServiceBudget MUSS IMMER aktualisiert werden für JobRad, auch wenn leer oder "Kein Service-Paket"
          // Das ServiceBudget kommt direkt aus der Excel-Datei und muss immer synchronisiert werden
          // Für JobRad ist ServiceBudget besonders wichtig - andere Anbieter haben es nicht
          const isJobRad = item.Anbieter && item.Anbieter.toLowerCase().includes("jobrad");
          if (isJobRad) {
            // Für JobRad: ServiceBudget IMMER setzen (auch wenn undefined/leer)
            // undefined/leer bedeutet "Kein Service-Paket" und wird zu null normalisiert
            mergedItem.ServiceBudget = item.ServiceBudget !== undefined ? item.ServiceBudget : null;
          } else if (item.ServiceBudget !== undefined && item.ServiceBudget !== null && item.ServiceBudget !== "") {
            // Für andere Anbieter: Nur setzen wenn vorhanden
            mergedItem.ServiceBudget = item.ServiceBudget;
          }
          
          // Schutz: Wenn Status im Import leer ist, behalte den bestehenden Status
          if (!mergedItem.Status || mergedItem.Status === "Nicht kontaktiert") {
            delete mergedItem.Status;
          }

          if (!mergedItem.ServiceStatus || mergedItem.ServiceStatus === "Nicht kontaktiert") {
            delete mergedItem.ServiceStatus;
          }
          
          // Schutz: Wenn Mitarbeiter im Import leer ist, behalte den bestehenden Mitarbeiter
          if (!mergedItem.Mitarbeiter) {
            delete mergedItem.Mitarbeiter;
          }
          
          // Schutz: Wenn Historie im Import leer ist, behalte die bestehende Historie
          if (!mergedItem.Historie || !Array.isArray(mergedItem.Historie) || mergedItem.Historie.length === 0) {
            delete mergedItem.Historie;
          }
          
          map.set(k, { ...base, ...mergedItem });
          updated++;
        } else {
          map.set(k, item);
          added++;
        }
      }
      
      const result = Array.from(map.values());
      console.log(`bulkUpsert: ${added} neue Verträge hinzugefügt, ${updated} aktualisiert, Gesamt: ${result.length} (Import-Größe: ${incoming.length})`);
      return result;
    });

    // WICHTIG: Backend synchronisieren - WARTE auf Abschluss!
    // Bei großen Imports (z.B. Bikeleasing) muss die Synchronisation abgeschlossen sein
    // bevor wir weitermachen, sonst gehen Daten verloren
    // Warte kurz, damit State-Update abgeschlossen ist, dann synchronisiere
    await new Promise(resolve => setTimeout(resolve, 100));
    
    console.log(`🔄 Starte Backend-Synchronisation für ${incoming.length} Verträge...`);
    try {
      await syncContractsToBackend(incoming);
      console.log(`✅ Backend-Synchronisation erfolgreich abgeschlossen für ${incoming.length} Verträge`);
    } catch (err) {
        console.error("✗ Backend-Synchronisation nach Import fehlgeschlagen:", err);
      console.error("   Fehler-Details:", err.message, err.stack);
      throw err; // Weiterwerfen, damit der Aufrufer weiß, dass es fehlgeschlagen ist
    }
  };

  // --- EMPLOYEES ---
  useEffect(() => {
    const loadEmployees = async () => {
      const token = api.getToken();
      const isAdmin = localStorage.getItem("is_admin") === "true";
      
      // Wenn eingeloggt und Admin, versuche vom Backend zu laden
      if (token && isAdmin) {
        try {
          const users = await api.getUsers();
          if (Array.isArray(users) && users.length > 0) {
            // Verwende Namen statt IDs für die Anzeige (Sicherheit)
            const employeeNames = users
              .map(u => u.name || u.employee_id) // Fallback auf ID falls kein Name vorhanden
              .filter(Boolean);
            setEmployees(employeeNames);
            console.log(`Loaded ${employeeNames.length} employees from backend`);
            return;
          }
        } catch (err) {
          console.error("Failed to load employees from backend:", err);
          // Fallback zu localStorage
        }
      }
      
      // Fallback: localStorage
    const saved = localStorage.getItem(EMPLOYEE_STORAGE_KEY);
    if (saved) {
      try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setEmployees(parsed);
            return;
          }
      } catch (e) {
        console.error("Failed to parse saved employees", e);
      }
      }
      
      // Letzter Fallback: Demo-Mitarbeiter
      setEmployees(["Verkauf", "Service", "Mitarbeiter 1", "Mitarbeiter 2"]);
    };
    
    loadEmployees();
  }, []);

  useEffect(() => {
    localStorage.setItem(EMPLOYEE_STORAGE_KEY, JSON.stringify(employees));
  }, [employees]);

  const addEmployee = (name) => {
    if (name && !employees.includes(name)) {
      setEmployees((prev) => [...prev, name]);
    }
  };

  const removeEmployee = (name) => {
    setEmployees((prev) => prev.filter((e) => e !== name));
  };

  // --- SETTINGS ---
  useEffect(() => {
    const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (saved) {
      try {
        setSettings(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse saved settings", e);
      }
    } else {
      setSettings({
        leasingDays: { red: 90, orange: 90 },
        serviceDays: { green: 90, orange: 160, red: 360 },
      });
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  }, [settings]);

  const updateSettings = (newSettings) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  // Funktion zum expliziten Speichern aller Verträge
  const saveAllContracts = async () => {
    const token = api.getToken();
    if (!token) {
      console.error("Nicht eingeloggt - kann nicht speichern");
      return { success: false, error: "Nicht eingeloggt" };
    }

    console.log(`💾 Starte explizites Speichern aller ${contracts.length} Verträge...`);
    
    try {
      // Synchronisiere alle Verträge mit dem Backend
      await syncContractsToBackend(contracts);
      
      console.log(`✅ Alle Verträge wurden erfolgreich gespeichert!`);
      return { success: true, count: contracts.length };
    } catch (err) {
      console.error("❌ Fehler beim Speichern aller Verträge:", err);
      return { success: false, error: err.message };
    }
  };

  return {
    contracts,
    setContracts,
    loadContracts,
    updateContract,
    setStatusAndAssignee,
    setServiceStatus,
    bulkUpsert,
    syncContractsToBackend,
    bulkUpdateStatusAndAssignee,
    resetInProgressStatus,
    saveAllContracts,
    employees,
    addEmployee,
    removeEmployee,
    settings,
    updateSettings,
  };
}
