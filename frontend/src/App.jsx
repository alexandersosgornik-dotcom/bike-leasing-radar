import React, { useMemo, useState, useEffect } from "react";
import { useData } from "./hooks/useData";
import { daysUntil, isDueWithin, getLeasingUrgencyClass, getServiceUrgencyClass, getStatusStyle, STATUS_OPTIONS, VENDORS, isCriticalContract, isContractExpired, isInProgress, isCompletedOrNoInterest, normalizeServiceBudget } from "./utils/helpers";
import { api } from "./utils/api";

// 1 Minute Inaktivität (Auto-Logout)
const INACTIVITY_TIMEOUT = 1 * 60 * 1000; // 1 Minute
const WARNING_TIME = 10 * 1000; // 10 Sekunden vor Logout warnen

// Import Components
import { LoginPage } from "./components/LoginPage";
import { Header } from "./components/Header";
import { Tabs } from "./components/Tabs";
import { Filters } from "./components/Filters";
import { ContractDrawer } from "./components/ContractDrawer";
import { DashboardTab } from "./components/DashboardTab";
import { WorkQueueTab } from "./components/WorkQueueTab";
import { ContractsTab } from "./components/ContractsTab";
import { EmployeesTab } from "./components/EmployeesTab";
import { SettingsTab } from "./components/SettingsTab";
import { CustomersTab } from "./components/CustomersTab";
import { ReportsTab } from "./components/ReportsTab";
import { ImportModal } from "./components/ImportModal";
import { parseBusinessBike } from "./utils/parseBusinessBike";

function App() {
  // Login & Auth State
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isDataLoading, setIsDataLoading] = useState(true); // Startup: Daten werden geladen
  const [dataLoadingProgress, setDataLoadingProgress] = useState("Starte System...");

  // App State
  const {
    contracts,
    updateContract,
    setStatusAndAssignee,
    setServiceStatus,
    bulkUpsert,
    bulkUpdateStatusAndAssignee,
    resetInProgressStatus,
    saveAllContracts,
    employees,
    addEmployee,
    removeEmployee,
    settings,
    updateSettings,
    setContracts,
    loadContracts,
  } = useData();

  const [activeTab, setActiveTab] = useState("dashboard");
  const [drawerContract, setDrawerContract] = useState(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [showInactivityWarning, setShowInactivityWarning] = useState(false);

  // Filter State
  const [vendorFilter, setVendorFilter] = useState("Alle");
  const [statusFilter, setStatusFilter] = useState("Alle");
  const [employeeFilter, setEmployeeFilter] = useState("Alle");
  const [companyFilter, setCompanyFilter] = useState("Alle");
  const [query, setQuery] = useState("");
  
  // Mapping zwischen Mitarbeiter-Namen und IDs (für Filterung)
  const [employeeNameToId, setEmployeeNameToId] = useState({});
  
  // Lade Mapping zwischen Namen und IDs
  useEffect(() => {
    const loadEmployeeMapping = async () => {
      const token = api.getToken();
      const isAdmin = localStorage.getItem("is_admin") === "true";
      
      if (token && isAdmin) {
        try {
          const users = await api.getUsers();
          if (Array.isArray(users)) {
            const mapping = {};
            users.forEach(u => {
              if (u.name && u.employee_id) {
                mapping[u.name] = u.employee_id;
              } else if (u.employee_id) {
                // Fallback: Wenn kein Name vorhanden, verwende ID als Key
                mapping[u.employee_id] = u.employee_id;
              }
            });
            setEmployeeNameToId(mapping);
          }
        } catch (err) {
          console.error("Failed to load employee mapping:", err);
        }
      }
    };
    
    loadEmployeeMapping();
  }, [isAdmin]);

  // Cache Clearing on Reload (F5) und beim ersten Laden
  useEffect(() => {
    // Leere Browser-Cache bei jedem Laden
    if ('caches' in window) {
      caches.keys().then((names) => {
        names.forEach((name) => {
          caches.delete(name);
        });
      });
    }

    // Leere Service Worker Cache falls vorhanden
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        registrations.forEach((registration) => {
          registration.unregister();
        });
      });
    }

    const navigation = performance.getEntriesByType('navigation')[0];
    if (navigation?.type === 'reload' || navigation?.type === 'navigate') {
      // Bei F5/Reload oder Navigation: Cookies und localStorage löschen
      localStorage.removeItem('auth_token');
      localStorage.removeItem('current_user');
      localStorage.removeItem('current_user_id');
      localStorage.removeItem('is_admin');
      api.clearToken();
      
      // Leere auch Vite-Cache
      if (window.location.search) {
        const url = new URL(window.location.href);
        url.searchParams.set('_t', Date.now().toString());
        window.history.replaceState({}, '', url);
      }
    }
  }, []);

  // Prüfe ob bereits eingeloggt
  useEffect(() => {
    const token = api.getToken();
    const savedUser = localStorage.getItem("current_user");
    const savedIsAdmin = localStorage.getItem("is_admin") === "true";
    
    if (token && savedUser) {
      setIsLoggedIn(true);
      setCurrentUser(savedUser);
      setIsAdmin(savedIsAdmin);
    }
    setLoading(false);
  }, []);

  // Flag um zu verhindern, dass Import mehrmals läuft - nur einmal beim Start
  const importStartedRef = React.useRef(false);

  // Startup: Daten-Check und Import VOR Login - läuft beim App-Start
  useEffect(() => {
    // Verhindere mehrfache Imports - nur einmal beim Start
    if (importStartedRef.current) {
      return;
    }
    importStartedRef.current = true;

    const performStartupDataCheck = async () => {
      try {
        setDataLoadingProgress("Prüfe Excel-Dateien...");
        await new Promise(resolve => setTimeout(resolve, 300));

        let hasJobrad = false;
        let hasBikeleasing = false;

        // Prüfe Jobrad-Datei
        try {
          const jobradResponse = await fetch('/merged_jobrad.xlsx');
          if (jobradResponse.ok) {
            hasJobrad = true;
            setDataLoadingProgress("✓ Jobrad-Datei gefunden");
            await new Promise(resolve => setTimeout(resolve, 400));
          }
        } catch (e) {
          console.log("Jobrad-Datei nicht gefunden");
        }

        // Prüfe Bikeleasing-Datei
        try {
          const bikeleasingResponse = await fetch('/Bikeleasing.xlsx');
          if (bikeleasingResponse.ok) {
            hasBikeleasing = true;
            setDataLoadingProgress("✓ Bikeleasing-Datei gefunden");
            await new Promise(resolve => setTimeout(resolve, 400));
          }
        } catch (e) {
          console.log("Bikeleasing-Datei nicht gefunden");
        }

        if (hasJobrad || hasBikeleasing) {
          setDataLoadingProgress("Bereite Daten vor...");
          await new Promise(resolve => setTimeout(resolve, 500));
        }

        setDataLoadingProgress("✓ Daten-Check abgeschlossen");
        await new Promise(resolve => setTimeout(resolve, 500));
        
      } catch (error) {
        console.error('Fehler beim Startup-Daten-Check:', error);
      } finally {
        // Startup abgeschlossen - Login jetzt möglich
        // Kurze Verzögerung für bessere UX
        await new Promise(resolve => setTimeout(resolve, 300));
        setIsDataLoading(false);
      }
    };

    // Starte Startup-Check sofort
    performStartupDataCheck();
  }, []); // Läuft nur einmal beim App-Start

  // Auto-Import von merged_jobrad.xlsx - DEAKTIVIERT
  // Der Import sollte nur manuell über das ImportModal gestartet werden
  // Das verhindert unnötige 409 Conflicts und Requests beim Login
  useEffect(() => {
    if (!isLoggedIn || isDataLoading) return; // Nur wenn eingeloggt UND Startup fertig

    // DEAKTIVIERT: Auto-Import beim Login
    // Verwenden Sie stattdessen den manuellen Import über das ImportModal
    console.log('📋 Auto-Import beim Login deaktiviert. Verwenden Sie den manuellen Import über das ImportModal.');
    return;

    const autoImportJobrad = async () => {
      try {
        const filePath = '/merged_jobrad.xlsx';
        
        // Versuche Datei zu laden
        const response = await fetch(filePath);
        if (!response.ok) {
          console.log('merged_jobrad.xlsx nicht gefunden - überspringe Auto-Import');
          // WICHTIG: Auch wenn Jobrad-Datei nicht gefunden wird, prüfe Bikeleasing, Deutsche Dienstrad und Eurorad
          console.log("🚀 Jobrad-Datei nicht gefunden, aber prüfe andere Imports...");
          try {
            await autoImportBikeleasing();
          } catch (bikeleasingErr) {
            console.error("❌ Fehler beim Bikeleasing-Import:", bikeleasingErr);
          }
          
          try {
            await autoImportDeutscheDienstrad();
          } catch (ddErr) {
            console.error("❌ Fehler beim Deutsche Dienstrad-Import:", ddErr);
          }
          
          try {
            await autoImportEurorad();
          } catch (euroradErr) {
            console.error("❌ Fehler beim Eurorad-Import:", euroradErr);
          }
          
          try {
            await autoImportBusinessBike();
          } catch (bbErr) {
            console.error("❌ Fehler beim BusinessBike-Import:", bbErr);
          }
          return;
        }

        // WICHTIG: localStorage wird NICHT verwendet, da der Cache immer geleert wird
        // Prüfe stattdessen, ob Backend bereits JobRad-Datensätze enthält
        // Import wird immer durchgeführt, um Service-Pakete zu aktualisieren
        const lastModified = response.headers.get('last-modified');
        const fileETag = response.headers.get('etag');
        
        console.log('📥 Starte JobRad-Import (localStorage wird nicht verwendet)');
        if (lastModified) {
          console.log(`   Datei geändert: ${new Date(lastModified).toLocaleString('de-DE')}`);
        }
        if (fileETag) {
          console.log(`   ETag: ${fileETag}`);
            }
            
        // Prüfe Backend auf vorhandene JobRad-Datensätze
        // Wenn bereits viele Datensätze vorhanden sind, überspringe Import beim Login
        // (Service-Pakete werden beim nächsten manuellen Import aktualisiert)
          try {
            const existingDatasets = await api.getDatasets();
          const jobradDatasets = existingDatasets.filter(d => 
            d.anbieter && d.anbieter.toLowerCase().includes("jobrad")
          );
          
          // Wenn bereits viele JobRad-Datensätze vorhanden sind (>100), überspringe Auto-Import beim Login
          // Das verhindert viele 409 Conflicts und unnötige Requests
          if (jobradDatasets.length > 100) {
            console.log(`📊 Backend enthält bereits ${jobradDatasets.length} JobRad-Datensätze`);
            console.log(`   → Auto-Import beim Login übersprungen (zu viele Datensätze vorhanden)`);
            console.log(`   → Verwenden Sie manuellen Import, um Service-Pakete zu aktualisieren`);
            
            // Starte trotzdem andere Imports
              try {
                await autoImportBikeleasing();
              } catch (bikeleasingErr) {
                console.error("❌ Fehler beim Bikeleasing-Import:", bikeleasingErr);
              }
              
              try {
                await autoImportDeutscheDienstrad();
              } catch (ddErr) {
                console.error("❌ Fehler beim Deutsche Dienstrad-Import:", ddErr);
              }
              
              try {
                await autoImportEurorad();
              } catch (euroradErr) {
                console.error("❌ Fehler beim Eurorad-Import:", euroradErr);
              }
            
            try {
              await autoImportBusinessBike();
            } catch (bbErr) {
              console.error("❌ Fehler beim BusinessBike-Import:", bbErr);
            }
            
            return; // Überspringe JobRad-Import
          } else if (jobradDatasets.length > 0) {
            console.log(`📊 Backend enthält bereits ${jobradDatasets.length} JobRad-Datensätze`);
            console.log(`   → Import wird durchgeführt, um Service-Pakete zu aktualisieren`);
        } else {
            console.log(`📊 Keine JobRad-Datensätze im Backend gefunden - neuer Import`);
          }
        } catch (backendCheckError) {
          console.warn("⚠️ Konnte Backend nicht prüfen, führe Import durch:", backendCheckError);
        }

        // Lade und parse Excel-Datei
        const arrayBuffer = await response.arrayBuffer();
        const XLSX = await import('xlsx');
        const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        // WICHTIG: raw: false bedeutet, dass Datumswerte als Strings zurückgegeben werden
        // cellDates: true bedeutet, dass Datumswerte als Date-Objekte zurückgegeben werden können
        const data = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: "" });
        
        // Debug: Zeige die ersten Zeilen
        console.log("🔍 Excel-Datei Analyse:");
        console.log("Header (Zeile 0):", data[0]);
        console.log("Erste Datenzeile (Zeile 1):", data[1]);
        console.log("Anzahl Spalten:", data[0] ? data[0].length : 0);
        console.log("Anzahl Zeilen:", data.length);
        
        // Debug: Zeige Spalte Y (Index 24) speziell
        if (data[0] && data[0].length > 24) {
          console.log(`📊 Spalte Y (Index 24) Header: "${data[0][24]}"`);
        }
        if (data[1] && data[1].length > 24) {
          console.log(`📊 Spalte Y (Index 24) erste Datenzeile: "${data[1][24]}" (Typ: ${typeof data[1][24]})`);
        }
        
        // Suche nach "Lisa Warken" in den ersten 200 Zeilen
        for (let i = 1; i < Math.min(200, data.length); i++) {
          if (data[i] && data[i][4] && String(data[i][4]).toLowerCase().includes("lisa") && String(data[i][4]).toLowerCase().includes("warken")) {
            console.log(`🔍 Lisa Warken gefunden in Zeile ${i}:`);
            console.log(`   Kunde: "${data[i][4]}"`);
            console.log(`   OrderID: "${data[i][0]}"`);
            console.log(`   ServiceBudget (Spalte Y, Index 24): "${data[i][24]}" (Typ: ${typeof data[i][24]})`);
            break;
          }
        }

        // Parse Daten (wie im ImportModal) - verwendet Header-basierte Spalten-Erkennung
        const parseJobrad = (data, headers = null) => {
          const rows = [];
          
          // Erste Zeile ist der Header - finde Spalten-Indizes
          // Wenn headers übergeben wurde, verwende diese, sonst nimm die erste Zeile
          const headerRow = headers || data[0] || [];
          
          // Finde Spalten-Indizes basierend auf Header-Text (case-insensitive)
          const findColumnIndex = (searchTerms) => {
            for (let i = 0; i < headerRow.length; i++) {
              const headerValue = String(headerRow[i] || "").toLowerCase().trim();
              for (const term of searchTerms) {
                const searchTerm = term.toLowerCase().trim();
                // Prüfe auf exakte Übereinstimmung oder ob der Header den Suchbegriff enthält
                if (headerValue === searchTerm || headerValue.includes(searchTerm)) {
                  return i;
                }
              }
            }
            return -1;
          };
          
          // Mappe Header-Namen zu Spalten-Indizes (basierend auf tatsächlichen Excel-Headern)
          // Die Header sind: "Auftrag", "Vor- und Nachname", "Modell", "Datum Genehmigung", "Datum Leasingende", etc.
          const colIndices = {
            auftrag: findColumnIndex(["auftrag", "order", "orderid"]), // Spalte 0: "Auftrag"
            kunde: findColumnIndex(["vor- und nachname", "vor und nachname", "kunde", "name"]), // Spalte 4: "Vor- und Nachname"
            modell: findColumnIndex(["modell", "produkt", "model"]), // Spalte 7: "Modell"
            start: findColumnIndex(["datum genehmigung", "genehmigung", "start", "beginn"]), // Spalte 2: "Datum Genehmigung"
            ende: findColumnIndex(["datum leasingende", "leasingende", "leasing ende", "ende", "enddatum"]), // Spalte 23: "Datum Leasingende"
            inspektion: findColumnIndex(["datum letzter inspektion", "inspektion", "letzter inspektion", "letzte inspektion"]), // Spalte 29: "Datum letzter InspektionTermin"
            serviceBudget: findColumnIndex([
              "anzahl offene services", 
              "offenes budget", 
              "service budget", 
              "service-budget",
              "service_budget",
              "anzahl offene services / offenes budget",
              "offene services",
              "services",
              "3/3", 
              "service", 
              "budget",
              "inspektionen",
              "anzahl inspektionen",
              "inspektionstermine",
              "offene inspektionen"
            ]), // Spalte Y (Index 24): "Anzahl offene Services / Offenes Budget"
            kundennummer: findColumnIndex(["kundennummer", "kdnr"]),
            vorname: findColumnIndex(["vorname", "vname"]),
            nachname: findColumnIndex(["nachname", "nname"]),
            ort: findColumnIndex(["ort", "stadt", "wohnort"]), // Spalte 27: "Ort"
            plz: findColumnIndex(["plz", "postleitzahl", "postleitz"]), // Spalte 26: "PLZ"
            telefon: findColumnIndex(["telefon", "tel", "phone"]), // Spalte 28: "Telefon"
            email: findColumnIndex(["e-mail", "email", "mail"]), // Spalte 5: "E-Mail"
            leasingrate: findColumnIndex(["leasingrate", "rate", "monatlich"]),
            rahmennummer: findColumnIndex(["rahmennummer", "rahmen", "rahmen-nr"]), // Spalte 11: "Rahmennummer"
            unternehmen: findColumnIndex(["unternehmen", "firma", "company"]), // Spalte 3: "Unternehmen"
            marke: findColumnIndex(["marke", "brand"]), // Spalte 8: "Marke"
            fahrradtyp: findColumnIndex(["fahrradtyp", "typ", "bike type"]), // Spalte 6: "Fahrradtyp"
          };
          
          // Debug: Zeige gefundene Indizes
          console.log("🔍 Auto-Import: Gefundene Spalten-Indizes:", colIndices);
          console.log("📋 Auto-Import: Header-Zeile (erste 10):", headerRow.slice(0, 10));
          console.log("📋 Auto-Import: Vollständige Header-Zeile:", headerRow);
          
          // Debug: Zeige ServiceBudget-Spalte speziell
          if (colIndices.serviceBudget >= 0) {
            console.log(`✅ ServiceBudget-Spalte gefunden bei Index ${colIndices.serviceBudget}: "${headerRow[colIndices.serviceBudget]}"`);
            // Zeige auch die ersten paar Werte aus dieser Spalte
            console.log(`📊 Erste 5 Werte aus ServiceBudget-Spalte (Index ${colIndices.serviceBudget}):`);
            for (let i = 1; i <= Math.min(5, data.length - 1); i++) {
              const value = data[i]?.[colIndices.serviceBudget];
              console.log(`  Zeile ${i}: "${value}" (Typ: ${typeof value})`);
            }
          } else {
            console.warn("⚠️ ServiceBudget-Spalte NICHT gefunden! Verfügbare Spalten:");
            headerRow.forEach((header, index) => {
              if (header && (String(header).toLowerCase().includes("service") || 
                  String(header).toLowerCase().includes("budget") ||
                  String(header).toLowerCase().includes("inspektion"))) {
                console.log(`  Index ${index}: "${header}"`);
              }
            });
            // Zeige auch Spalte Y (Index 24) explizit
            if (headerRow[24]) {
              console.log(`  Index 24 (Spalte Y): "${headerRow[24]}"`);
            }
          }
          
          // WICHTIG: Setze ServiceBudget IMMER auf Index 24 (Spalte Y), auch wenn Header-Suche fehlschlägt
          // Dies ist ein direkter Fallback, da wir wissen, dass die Daten in Spalte Y stehen
          if (colIndices.serviceBudget === -1) {
            console.warn("⚠️ ServiceBudget-Spalte nicht über Header gefunden, verwende direkten Index 24 (Spalte Y)");
            colIndices.serviceBudget = 24;
          }
          
          // Wenn keine Indizes gefunden wurden, versuche direkte Index-Zuordnung basierend auf bekannter Struktur
          if (colIndices.auftrag === -1 && headerRow.length > 0) {
            console.warn("⚠️ Header-Suche fehlgeschlagen, verwende direkte Index-Zuordnung");
            // Direkte Zuordnung basierend auf bekannter Excel-Struktur
            colIndices.auftrag = 0; // "Auftrag"
            colIndices.kunde = 4; // "Vor- und Nachname"
            colIndices.modell = 7; // "Modell"
            colIndices.start = 2; // "Datum Genehmigung"
            colIndices.ende = 23; // "Datum Leasingende"
            colIndices.inspektion = 29; // "Datum letzter InspektionTermin"
            colIndices.serviceBudget = 24; // Spalte Y (Index 24): "Anzahl offene Services / Offenes Budget"
            colIndices.ort = 27; // "Ort"
            colIndices.plz = 26; // "PLZ"
            colIndices.telefon = 28; // "Telefon"
            colIndices.email = 5; // "E-Mail"
            colIndices.rahmennummer = 11; // "Rahmennummer"
            colIndices.unternehmen = 3; // "Unternehmen"
            colIndices.marke = 8; // "Marke"
            colIndices.fahrradtyp = 6; // "Fahrradtyp"
            console.log("✅ Direkte Index-Zuordnung angewendet:", colIndices);
          }
          

          // Verarbeite Datenzeilen (ab Zeile 1, da Zeile 0 der Header ist)
          for (let rowIndex = 1; rowIndex < data.length; rowIndex++) {
            const row = data[rowIndex];
            if (!row || row.length === 0) continue; // Überspringe leere Zeilen
            
            const newRow = {};
            
            // Mappe Spalten basierend auf gefundenen Indizes
            if (colIndices.auftrag >= 0) newRow.OrderID = String(row[colIndices.auftrag] || "").trim();
            if (colIndices.kunde >= 0) newRow.Kunde = String(row[colIndices.kunde] || "").trim();
            if (colIndices.modell >= 0) newRow.Produkt = String(row[colIndices.modell] || "").trim();
            if (colIndices.start >= 0) newRow.Start = row[colIndices.start];
            if (colIndices.ende >= 0) newRow.Ende = row[colIndices.ende];
            if (colIndices.inspektion >= 0) newRow.LetzteInspektion = row[colIndices.inspektion];
            if (colIndices.serviceBudget >= 0) {
              const rawValue = row[colIndices.serviceBudget];
              
              // Debug: Zeige rohen Wert für erste 20 Zeilen
              if (rowIndex <= 20) {
                console.log(`📊 Zeile ${rowIndex} (${newRow.Kunde || newRow.OrderID || 'N/A'}), Spalte ${colIndices.serviceBudget}: rawValue =`, rawValue, `(Typ: ${typeof rawValue}, Länge: ${rawValue ? String(rawValue).length : 0})`);
              }
              
              // WICHTIG: raw: false sollte alle Werte als Strings zurückgeben
              // Aber manchmal gibt XLSX leere Strings "" zurück statt undefined
              // Prüfe explizit auf leere Strings
              if (rawValue !== undefined && rawValue !== null && rawValue !== "" && String(rawValue).trim() !== "") {
                // Behalte als String (raw: false sollte das bereits sicherstellen)
                const trimmedValue = String(rawValue).trim();
                newRow.ServiceBudget = trimmedValue;
                
                // Debug: Zeige verarbeiteten Wert
                if (rowIndex <= 20) {
                  console.log(`  → Verarbeitet zu:`, newRow.ServiceBudget, `(Typ: ${typeof newRow.ServiceBudget})`);
                }
              } else {
                newRow.ServiceBudget = undefined; // Wird später zu "0/3" normalisiert
                if (rowIndex <= 20) {
                  console.log(`  → Wert ist leer/undefined, wird zu "0/3" normalisiert`);
                }
              }
            } else {
              console.error(`❌ ServiceBudget-Spalte nicht gefunden! colIndices.serviceBudget = ${colIndices.serviceBudget}`);
            }
            if (colIndices.kundennummer >= 0) newRow.Kundennummer = String(row[colIndices.kundennummer] || "").trim();
            if (colIndices.vorname >= 0) newRow.Vorname = String(row[colIndices.vorname] || "").trim();
            if (colIndices.nachname >= 0) newRow.Nachname = String(row[colIndices.nachname] || "").trim();
            if (colIndices.ort >= 0) newRow.Ort = String(row[colIndices.ort] || "").trim();
            if (colIndices.plz >= 0) newRow.PLZ = String(row[colIndices.plz] || "").trim();
            if (colIndices.telefon >= 0) newRow.Telefon = String(row[colIndices.telefon] || "").trim();
            if (colIndices.email >= 0) newRow.Email = String(row[colIndices.email] || "").trim();
            if (colIndices.leasingrate >= 0) newRow.Leasingrate = parseFloat(row[colIndices.leasingrate]) || 0;
            // WICHTIG: Leere Rahmennummern müssen als null gesetzt werden, nicht als ""
            if (colIndices.rahmennummer >= 0) {
              const rahmennrValue = String(row[colIndices.rahmennummer] || "").trim();
              const rahmennrFinal = (rahmennrValue && rahmennrValue !== "" && rahmennrValue !== "#") ? rahmennrValue : null;
              newRow.Rahmennummer = rahmennrFinal;
            } else {
              newRow.Rahmennummer = null;
            }
            if (colIndices.unternehmen >= 0) newRow.Unternehmen = String(row[colIndices.unternehmen] || "").trim();
            if (colIndices.marke >= 0) newRow.Marke = String(row[colIndices.marke] || "").trim();
            if (colIndices.fahrradtyp >= 0) newRow.Fahrradtyp = String(row[colIndices.fahrradtyp] || "").trim();
            
            // Anbieter wird immer auf "JobRad" gesetzt (aus Dateinamen)
            newRow.Anbieter = "JobRad";

            // Clean up and format dates
            // XLSX kann Datumswerte als Date-Objekte, Strings oder Excel-Zahlen zurückgeben
            const formatExcelDate = (value) => {
              if (!value && value !== 0) return "";
              
              // Wenn bereits Date-Objekt
              if (value instanceof Date) {
                if (isNaN(value.getTime())) return "";
                const year = value.getFullYear();
                const month = String(value.getMonth() + 1).padStart(2, '0');
                const day = String(value.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
              }
              
              // Wenn String: Prüfe verschiedene Datumsformate
              if (typeof value === "string") {
                const trimmed = value.trim();
                if (!trimmed) return "";
                
                // ISO-Format: "2023-10-28" oder "2023-10-28T00:00:00"
                if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
                  return trimmed.split('T')[0]; // Nimm nur den Datumsteil
                }
                
                // DE-Format: "21.07.2025" oder "1.1.2001"
                const deMatch = trimmed.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
                if (deMatch) {
                  const day = deMatch[1].padStart(2, '0');
                  const month = deMatch[2].padStart(2, '0');
                  const year = deMatch[3];
                  // Validiere: Jahr sollte zwischen 2000 und 2100 sein
                  if (parseInt(year) >= 2000 && parseInt(year) <= 2100) {
                    return `${year}-${month}-${day}`;
                  } else {
                    console.warn(`⚠️ Ungültiges Datum erkannt: ${trimmed} (Jahr außerhalb des erwarteten Bereichs)`);
                    return "";
                  }
                }
                
                // Versuche als Date zu parsen (nur wenn es wie ein Datum aussieht)
                // Prüfe zuerst, ob es überhaupt wie ein Datum aussieht (enthält Zahlen und Trennzeichen)
                if (/^\d{1,2}[.\-/]\d{1,2}[.\-/]\d{2,4}/.test(trimmed) || /^\d{4}[.\-/]\d{1,2}[.\-/]\d{1,2}/.test(trimmed)) {
                  const parsedDate = new Date(trimmed);
                  if (!isNaN(parsedDate.getTime())) {
                    const year = parsedDate.getFullYear();
                    // Validiere: Jahr sollte zwischen 2000 und 2100 sein
                    if (year >= 2000 && year <= 2100) {
                      const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
                      const day = String(parsedDate.getDate()).padStart(2, '0');
                      return `${year}-${month}-${day}`;
                    }
                  }
                }
                
                // Wenn es nicht wie ein Datum aussieht, gib leeren String zurück (kein Warnung)
                return "";
              }
              
              // Wenn Zahl: Excel-Datumscode konvertieren (Tage seit 1900-01-01)
              if (typeof value === "number") {
                try {
                  // Excel-Datumscode: Tage seit 1900-01-01
                  // Excel hat einen Bug: 1900 wird als Schaltjahr behandelt, obwohl es keins war
                  const excelEpoch = new Date(1900, 0, 1);
                  const days = Math.floor(value) - 2; // -2 wegen Excel-Bug
                  const date = new Date(excelEpoch.getTime() + days * 24 * 60 * 60 * 1000);
                  
                  // Validiere: Jahr sollte zwischen 2000 und 2100 sein
                  const year = date.getFullYear();
                  if (year >= 2000 && year <= 2100) {
                    const month = String(date.getMonth() + 1).padStart(2, '0');
                    const day = String(date.getDate()).padStart(2, '0');
                    return `${year}-${month}-${day}`;
                  } else {
                    console.warn(`⚠️ Excel-Datumscode ergab ungültiges Jahr: ${year} (Wert: ${value})`);
                    return "";
                  }
                } catch (e) {
                  console.warn("Fehler bei Excel-Datumskonvertierung:", value, e);
                  return "";
                }
              }
              
              return "";
            };
            
            newRow.Start = formatExcelDate(newRow.Start);
            newRow.Ende = formatExcelDate(newRow.Ende);
            newRow.LetzteInspektion = formatExcelDate(newRow.LetzteInspektion);

            // WICHTIG: Ensure Kunde is set (aus Vorname + Nachname, falls Kunde nicht vorhanden)
            if (!newRow.Kunde || newRow.Kunde.trim() === "") {
              if (newRow.Vorname && newRow.Nachname) {
                newRow.Kunde = `${newRow.Vorname} ${newRow.Nachname}`.trim();
              } else if (newRow.Vorname) {
                newRow.Kunde = newRow.Vorname.trim();
              } else if (newRow.Nachname) {
                newRow.Kunde = newRow.Nachname.trim();
              }
            }
            
            // Debug: Zeige erste 3 Zeilen zur Kontrolle
            if (rowIndex <= 3) {
              console.log(`🔍 Zeile ${rowIndex + 1}: Kunde="${newRow.Kunde}", Vorname="${newRow.Vorname}", Nachname="${newRow.Nachname}", Ort="${newRow.Ort}", PLZ="${newRow.PLZ}"`);
            }

            // Debug: Zeige ServiceBudget vor Normalisierung (für alle Zeilen mit Kunde "Lisa Warken" oder erste 5 Zeilen)
            const isLisaWarken = newRow.Kunde && newRow.Kunde.toLowerCase().includes("lisa") && newRow.Kunde.toLowerCase().includes("warken");
            if (isLisaWarken || rowIndex <= 5) {
              console.log(`🔍 Zeile ${rowIndex} (${newRow.Kunde || newRow.OrderID}): ServiceBudget vor Normalisierung:`, {
                raw: newRow.ServiceBudget,
                type: typeof newRow.ServiceBudget,
                colIndex: colIndices.serviceBudget,
                rawFromExcel: colIndices.serviceBudget >= 0 ? row[colIndices.serviceBudget] : "N/A"
              });
            }
            
            // WICHTIG: Für JobRad MUSS ServiceBudget IMMER gesetzt werden, auch wenn leer
            // Leere Werte werden zu "Kein Service-Paket" normalisiert
            const normalizedBudget = normalizeServiceBudget(newRow.ServiceBudget);
            // Für JobRad: ServiceBudget IMMER setzen (auch wenn "Kein Service-Paket")
            newRow.ServiceBudget = normalizedBudget.display;
            
            // Debug: Zeige ServiceBudget nach Normalisierung
            if (isLisaWarken || rowIndex <= 5) {
              console.log(`✅ Zeile ${rowIndex} (${newRow.Kunde || newRow.OrderID}): ServiceBudget nach Normalisierung:`, normalizedBudget);
              console.log(`   → Finaler Wert: "${newRow.ServiceBudget}"`);
            }

            // WICHTIG: Status und Historie NICHT setzen beim Import
            // Diese werden nur gesetzt, wenn sie explizit in der Excel vorhanden sind
            // Ansonsten bleiben bestehende Werte erhalten (wichtig für Status-Updates)
            // newRow.Status wird NICHT gesetzt, damit bestehende Status nicht überschrieben werden
            // newRow.Historie wird NICHT gesetzt, damit bestehende Historie nicht überschrieben wird

            rows.push(newRow);
          }
          return rows;
        };

        // Übergebe Header-Zeile separat, damit sie nicht als Datenzeile interpretiert wird
        const parsedData = parseJobrad(data.slice(1), data[0]); // Skip header row, übergebe Header separat
        
        if (parsedData.length > 0) {
          // WICHTIG: bulkUpsert aktualisiert nur existierende Datensätze (basierend auf OrderID/Rahmennummer)
          // und fügt neue hinzu. Bestehende Datensätze, die nicht in der Excel-Datei sind, bleiben unverändert.
          console.log(`📥 Starte Import von ${parsedData.length} Verträgen...`);
          await bulkUpsert(parsedData);
          
          // WICHTIG: Warte auf Backend-Synchronisation (wie bei Bikeleasing)
          const waitTime = parsedData.length > 200 ? 15000 : parsedData.length > 100 ? 10000 : 5000;
          console.log(`   → Warte ${waitTime}ms für Backend-Synchronisation...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          
          // WICHTIG: localStorage wird NICHT verwendet, da der Cache immer geleert wird
          console.log(`✓ Jobrad Auto-Import abgeschlossen: ${parsedData.length} Verträge verarbeitet`);
          
          // WICHTIG: Starte Bikeleasing-Import direkt nach Jobrad (ohne Verzögerung)
          // Beide Imports laufen sequenziell zusammen
          console.log("🚀 Starte Bikeleasing-Import direkt nach Jobrad...");
          try {
            await autoImportBikeleasing();
          } catch (bikeleasingErr) {
            console.error("❌ Fehler beim Bikeleasing-Import:", bikeleasingErr);
          }
          
          // WICHTIG: Starte Deutsche Dienstrad Import IMMER nach Bikeleasing (auch wenn Bikeleasing fehlgeschlagen ist)
          console.log("🚀 Starte Deutsche Dienstrad-Import nach Bikeleasing...");
          try {
            await autoImportDeutscheDienstrad();
          } catch (ddErr) {
            console.error("❌ Fehler beim Deutsche Dienstrad-Import:", ddErr);
          }
          
          // Starte Eurorad-Import nach Deutsche Dienstrad
          console.log("🚀 Starte Eurorad-Import nach Deutsche Dienstrad...");
          try {
            await autoImportEurorad();
          } catch (euroradErr) {
            console.error("❌ Fehler beim Eurorad-Import:", euroradErr);
          }
          
          // Starte BusinessBike-Import nach Eurorad
          console.log("🚀 Starte BusinessBike-Import nach Eurorad...");
          try {
            await autoImportBusinessBike();
          } catch (bbErr) {
            console.error("❌ Fehler beim BusinessBike-Import:", bbErr);
          }
        }
      } catch (error) {
        console.error('Fehler beim Auto-Import von merged_jobrad.xlsx:', error);
      }
    };

    // DEAKTIVIERT: Auto-Import beim Login
    // Der Import sollte nur manuell über das ImportModal gestartet werden
    // Das verhindert unnötige 409 Conflicts und Requests beim Login
    // const timer = setTimeout(() => {
    //   autoImportJobrad();
    // }, 500);
    // return () => clearTimeout(timer);
  }, [isLoggedIn]); // WICHTIG: Nur isLoggedIn als Dependency - bulkUpsert wird innerhalb der Funktion verwendet, muss nicht in Dependencies

  // Auto-Import von Bikeleasing.xlsx - wird von autoImportJobrad aufgerufen
  // WICHTIG: Kein separates useEffect mehr, um doppelte Imports zu vermeiden
  const autoImportBikeleasing = async () => {
      try {
        const filePath = '/Bikeleasing.xlsx';
        
        // Versuche Datei zu laden
        console.log(`🔍 Prüfe Bikeleasing.xlsx beim Start...`);
        const response = await fetch(filePath);
        
        if (!response.ok) {
          console.error(`❌ Bikeleasing.xlsx nicht gefunden (Status: ${response.status}) - überspringe Auto-Import`);
          return;
        }

        // WICHTIG: Prüfe ob GENUG Bikeleasing-Daten vorhanden sind (nicht nur ob welche vorhanden sind)
        // Erwartet werden ~220 Bikeleasing-Verträge aus der Excel-Datei
        // Wenn weniger als 100 vorhanden sind, ist der Import unvollständig → Import durchführen
        let shouldImport = true;
        try {
          const existingDatasets = await api.getDatasets();
          console.log(`🔍 Prüfe Backend: ${existingDatasets.length} Gesamt-Datensätze gefunden`);
          
          const bikeleasingCount = existingDatasets.filter(d => 
            d.anbieter && (
              d.anbieter.toLowerCase().includes("bikeleasing") || 
              d.anbieter.toLowerCase().includes("businessbike") ||
              d.anbieter === "Bikeleasing Service" ||
              d.anbieter === "Businessbike"
            )
          ).length;
          
          console.log(`🔍 Bikeleasing-Datensätze im Backend: ${bikeleasingCount}`);
          
          // WICHTIG: Nur wenn mindestens 100 Bikeleasing-Datensätze vorhanden sind, ist der Import vollständig
          // Sonst ist der Import unvollständig oder fehlgeschlagen → Import durchführen
          if (bikeleasingCount >= 100) {
            console.log(`✅ Backend enthält bereits ${bikeleasingCount} Bikeleasing-Datensätze – Import nicht nötig`);
            shouldImport = false;
          } else {
            console.log(`⚠️ Nur ${bikeleasingCount} Bikeleasing-Datensätze gefunden (erwartet: ~220)`);
            console.log(`   → Import ist unvollständig oder fehlgeschlagen → Führe Import durch`);
            shouldImport = true;
          }
        } catch (backendCheckError) {
          console.warn("⚠️ Konnte Backend nicht prüfen, führe Import durch:", backendCheckError);
          shouldImport = true;
        }
        
        if (!shouldImport) {
          console.log('⏭️ Import wird übersprungen - genug Daten bereits vorhanden');
          return;
        }
        
        // KEINE Bikeleasing-Daten vorhanden → IMPORTIERE ALLE
        console.log('📥📥📥 STARTE VOLLSTÄNDIGEN BIKELEASING-IMPORT...');

        // Lade und parse Excel-Datei
        console.log("📥 Lade Bikeleasing.xlsx Datei...");
        
        // Prüfe ob Response wirklich eine Excel-Datei ist (nicht HTML)
        const contentType = response.headers.get('content-type') || '';
        const responseText = await response.clone().text();
        
        // Wenn die Antwort HTML ist (z.B. 404-Seite), ist die Datei nicht gefunden
        if (responseText.trim().startsWith('<!DOCTYPE') || responseText.trim().startsWith('<html') || contentType.includes('text/html')) {
          console.error("❌ Datei nicht gefunden! Server gibt HTML zurück (wahrscheinlich 404-Seite)");
          console.error(`   Response-Status: ${response.status}`);
          console.error(`   Content-Type: ${contentType}`);
          console.error(`   Bitte prüfen Sie:`);
          console.error(`   1. Datei liegt im frontend/public/ Ordner: Bikeleasing.xlsx`);
          console.error(`   2. Frontend-Server wurde neu gestartet nach dem Kopieren`);
          console.error(`   3. Datei-Name ist exakt: Bikeleasing.xlsx (Groß-/Kleinschreibung beachten)`);
          return;
        }
        
        const arrayBuffer = await response.arrayBuffer();
        console.log(`✅ Datei geladen: ${arrayBuffer.byteLength} Bytes`);
        
        if (arrayBuffer.byteLength === 0) {
          console.error("❌ Datei ist leer!");
          return;
        }
        
        // Prüfe ob es wirklich eine Excel-Datei ist (Excel-Dateien beginnen mit bestimmten Bytes)
        const firstBytes = new Uint8Array(arrayBuffer.slice(0, 8));
        const isExcel = firstBytes[0] === 0x50 && firstBytes[1] === 0x4B; // ZIP-Signatur (Excel ist ZIP-basiert)
        
        if (!isExcel) {
          console.error("❌ Datei ist keine gültige Excel-Datei!");
          console.error(`   Erste Bytes: ${Array.from(firstBytes).map(b => '0x' + b.toString(16)).join(' ')}`);
          return;
        }
        
        const XLSX = await import('xlsx');
        console.log("📊 Parse Excel-Datei...");
        
        let data;
        try {
          const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: 'array' });
          console.log(`✅ Workbook geladen: ${workbook.SheetNames.length} Sheets`);
          
          if (workbook.SheetNames.length === 0) {
            console.error("❌ Keine Sheets in der Excel-Datei gefunden!");
            return;
          }
          
          const sheet = workbook.Sheets[workbook.SheetNames[0]];
          data = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: "" });
          console.log(`✅ Daten geparst: ${data.length} Zeilen`);
        } catch (parseError) {
          console.error("❌ Fehler beim Parsen der Excel-Datei:", parseError);
          return;
        }
        
        console.log("🔍 Bikeleasing Excel-Datei Analyse:");
        console.log("Header (Zeile 0):", data[0]);
        console.log("Erste Datenzeile (Zeile 1):", data[1]);
        console.log("Anzahl Spalten:", data[0] ? data[0].length : 0);
        console.log("Anzahl Zeilen:", data.length);
        
        // Prüfe ob Daten vorhanden sind
        if (!data || data.length < 2) {
          console.warn("⚠️ Bikeleasing.xlsx enthält keine Daten (nur Header oder leer)");
          return;
        }

        // Parse Daten für Bikeleasing
        const parseBikeleasing = (data, headers = null) => {
          const rows = [];
          const headerRow = headers || data[0] || [];
          
          const findColumnIndex = (searchTerms) => {
            for (let i = 0; i < headerRow.length; i++) {
              const headerValue = String(headerRow[i] || "").toLowerCase().trim();
              for (const term of searchTerms) {
                const searchTerm = term.toLowerCase().trim();
                if (headerValue === searchTerm || headerValue.includes(searchTerm)) {
                  return i;
                }
              }
            }
            return -1;
          };
          
          const colIndices = {
            auftrag: findColumnIndex(["leasingvertragsnummer", "auftrag", "order", "orderid", "bestellnummer", "vertragsnummer", "vertrag"]),
            kunde: findColumnIndex(["vor- und nachname", "vor und nachname", "kunde", "name", "kundenname"]),
            modell: findColumnIndex(["modell", "produkt", "model", "fahrrad", "bike"]),
            start: findColumnIndex(["vertragsbeginn", "bestelldatum", "datum genehmigung", "genehmigung", "start", "beginn", "leasingbeginn"]),
            ende: findColumnIndex(["leasinglaufzeitende", "vorzeitiges vertragsende", "datum leasingende", "leasingende", "leasing ende", "ende", "enddatum", "vertragsende"]),
            inspektion: findColumnIndex(["datum letzter inspektion", "inspektion", "letzter inspektion", "letzte inspektion", "letzte wartung", "wartung"]),
            serviceBudget: findColumnIndex([
              "anzahl offene services", 
              "offenes budget", 
              "service budget", 
              "service-budget",
              "service_budget",
              "anzahl offene services / offenes budget",
              "offene services",
              "services",
              "service", 
              "budget",
              "inspektionen",
              "anzahl inspektionen",
              "inspektionstermine",
              "offene inspektionen",
              "inspektionspaket"
            ]),
            kundennummer: findColumnIndex(["personalnummer", "kundennummer", "kdnr", "kunden-nr", "kundennr"]),
            vorname: findColumnIndex(["vorname", "vname"]),
            nachname: findColumnIndex(["nachname", "nname"]),
            ort: findColumnIndex(["ort", "stadt", "wohnort"]),
            plz: findColumnIndex(["plz", "postleitzahl", "postleitz"]),
            telefon: findColumnIndex(["telefon", "tel", "phone", "telefonnummer"]),
            email: findColumnIndex(["e-mail", "email", "mail"]),
            leasingrate: findColumnIndex(["leasingrate brutto", "leasingrate netto", "leasingrate", "rate", "monatlich", "monatsrate"]),
            rahmennummer: findColumnIndex(["rahmennummer", "rahmen", "rahmen-nr", "rahmen nr", "rahmen-nummer"]),
            unternehmen: findColumnIndex(["arbeitgeber", "unternehmen", "firma", "company"]),
            marke: findColumnIndex(["marke", "brand", "hersteller"]),
            fahrradtyp: findColumnIndex(["fahrradtyp", "typ", "bike type", "radtyp"]),
            anbieter: findColumnIndex(["anbieter", "provider", "vendor", "leasinganbieter", "leasing-anbieter"]),
            haendler: findColumnIndex(["händler", "haendler", "dealer"]),
          };
          
          console.log("🔍 Bikeleasing Auto-Import: Gefundene Spalten-Indizes:", colIndices);
          
          // Prüfe ob wichtige Spalten gefunden wurden
          if (colIndices.auftrag === -1) {
            console.warn("⚠️ WICHTIG: OrderID/Auftrag-Spalte nicht gefunden! Header:", headerRow);
          }
          if (colIndices.kunde === -1) {
            console.warn("⚠️ WICHTIG: Kunde-Spalte nicht gefunden! Header:", headerRow);
          }
          
          // Verarbeite Datenzeilen
          for (let rowIndex = 1; rowIndex < data.length; rowIndex++) {
            const row = data[rowIndex];
            if (!row || row.length === 0) continue;
            
            const newRow = {};
            
            // WICHTIG: OrderID ist erforderlich für bulkUpsert
            if (colIndices.auftrag >= 0) {
              newRow.OrderID = String(row[colIndices.auftrag] || "").trim();
            }
            
            // Wenn keine OrderID gefunden, versuche Fallback-Strategien
            if (!newRow.OrderID || newRow.OrderID === "") {
              // Fallback 1: Verwende Rahmennummer als OrderID (falls vorhanden)
              if (colIndices.rahmennummer >= 0 && row[colIndices.rahmennummer]) {
                newRow.OrderID = `BIKE-${String(row[colIndices.rahmennummer]).trim()}`;
                console.log(`⚠️ Zeile ${rowIndex + 1}: Keine OrderID, verwende Rahmennummer als OrderID: ${newRow.OrderID}`);
              } else {
                // Fallback 2: Verwende Kunde + Start-Datum
                const kunde = colIndices.kunde >= 0 ? String(row[colIndices.kunde] || "").trim() : "";
                const start = colIndices.start >= 0 ? String(row[colIndices.start] || "").trim() : "";
                if (kunde && start) {
                  newRow.OrderID = `BIKE-${kunde.substring(0, 10).replace(/\s+/g, '-')}-${start.substring(0, 10)}`;
                  console.log(`⚠️ Zeile ${rowIndex + 1}: Keine OrderID, erstelle aus Kunde+Datum: ${newRow.OrderID}`);
                } else {
                  console.warn(`⚠️ Zeile ${rowIndex + 1}: Keine OrderID und keine Fallback-Möglichkeit, überspringe Zeile`);
                  continue;
                }
              }
            }
            // WICHTIG: Lese Vorname und Nachname ZUERST aus Excel
            if (colIndices.vorname >= 0) newRow.Vorname = String(row[colIndices.vorname] || "").trim();
            if (colIndices.nachname >= 0) newRow.Nachname = String(row[colIndices.nachname] || "").trim();
            
            // WICHTIG: Setze Kunde aus Vorname + Nachname (wenn vorhanden)
            // Nur wenn Vorname/Nachname nicht vorhanden sind, verwende das Kunde-Feld aus Excel
            if (newRow.Vorname || newRow.Nachname) {
              newRow.Kunde = `${newRow.Vorname || ""} ${newRow.Nachname || ""}`.trim();
            } else if (colIndices.kunde >= 0) {
              newRow.Kunde = String(row[colIndices.kunde] || "").trim();
            }
            
            if (colIndices.modell >= 0) newRow.Produkt = String(row[colIndices.modell] || "").trim();
            if (colIndices.start >= 0) newRow.Start = row[colIndices.start];
            if (colIndices.ende >= 0) newRow.Ende = row[colIndices.ende];
            if (colIndices.inspektion >= 0) newRow.LetzteInspektion = row[colIndices.inspektion];
            if (colIndices.serviceBudget >= 0) {
              const rawValue = row[colIndices.serviceBudget];
              if (rawValue !== undefined && rawValue !== null && rawValue !== "" && String(rawValue).trim() !== "") {
                newRow.ServiceBudget = String(rawValue).trim();
              } else {
                newRow.ServiceBudget = undefined;
              }
            }
            if (colIndices.kundennummer >= 0) newRow.Kundennummer = String(row[colIndices.kundennummer] || "").trim();
            if (colIndices.ort >= 0) {
              const ortValue = row[colIndices.ort];
              // Entferne ",00" Suffix falls vorhanden (kann von Excel kommen)
              newRow.Ort = String(ortValue || "").trim().replace(/,\s*00$/, "");
            }
            if (colIndices.plz >= 0) {
              const plzValue = row[colIndices.plz];
              // Entferne ",00" Suffix falls vorhanden (kann von Excel kommen)
              // WICHTIG: PLZ sollte eine Zahl sein, keine Dezimalzahl
              const plzStr = String(plzValue || "").trim();
              newRow.PLZ = plzStr.replace(/,\s*00$/, "").replace(/\.0+$/, "");
            }
            if (colIndices.telefon >= 0) newRow.Telefon = String(row[colIndices.telefon] || "").trim();
            if (colIndices.email >= 0) newRow.Email = String(row[colIndices.email] || "").trim();
            if (colIndices.leasingrate >= 0) newRow.Leasingrate = parseFloat(row[colIndices.leasingrate]) || 0;
            // WICHTIG: Leere Rahmennummern müssen als null gesetzt werden, nicht als ""
            if (colIndices.rahmennummer >= 0) {
              const rahmennrValue = String(row[colIndices.rahmennummer] || "").trim();
              newRow.Rahmennummer = (rahmennrValue && rahmennrValue !== "" && rahmennrValue !== "#") ? rahmennrValue : null;
            } else {
              newRow.Rahmennummer = null;
            }
            if (colIndices.unternehmen >= 0) newRow.Unternehmen = String(row[colIndices.unternehmen] || "").trim();
            if (colIndices.marke >= 0) newRow.Marke = String(row[colIndices.marke] || "").trim();
            if (colIndices.fahrradtyp >= 0) newRow.Fahrradtyp = String(row[colIndices.fahrradtyp] || "").trim();
            
            // WICHTIG: Anbieter ist IMMER "Bikeleasing Service" für Bikeleasing.xlsx Dateien
            // Die Datei "Bikeleasing.xlsx" enthält IMMER Daten von Bikeleasing Service
            // "Händler" ist NICHT der Anbieter, sondern der Händler (z.B. "Nico Ockengfels")
            newRow.Anbieter = "Bikeleasing Service";
            
            // Optional: Speichere Händler-Information (falls später benötigt)
            if (colIndices.haendler >= 0 && row[colIndices.haendler]) {
              const haendlerValue = String(row[colIndices.haendler] || "").trim();
              // Händler könnte in Notizen gespeichert werden, falls benötigt
              // newRow.Notizen = (newRow.Notizen || "") + (haendlerValue ? `\nHändler: ${haendlerValue}` : "");
            }

            // Format dates (gleiche Logik wie bei Jobrad)
            const formatExcelDate = (value) => {
              if (!value && value !== 0) return "";
              if (value instanceof Date) {
                if (isNaN(value.getTime())) return "";
                const year = value.getFullYear();
                const month = String(value.getMonth() + 1).padStart(2, '0');
                const day = String(value.getDate()).padStart(2, '0');
                return `${year}-${month}-${day}`;
              }
              if (typeof value === "string") {
                const trimmed = value.trim();
                if (!trimmed) return "";
                if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
                  return trimmed.split('T')[0];
                }
                const deMatch = trimmed.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
                if (deMatch) {
                  const day = deMatch[1].padStart(2, '0');
                  const month = deMatch[2].padStart(2, '0');
                  const year = deMatch[3];
                  if (parseInt(year) >= 2000 && parseInt(year) <= 2100) {
                    return `${year}-${month}-${day}`;
                  }
                }
                if (/^\d{1,2}[.\-/]\d{1,2}[.\-/]\d{2,4}/.test(trimmed) || /^\d{4}[.\-/]\d{1,2}[.\-/]\d{1,2}/.test(trimmed)) {
                  const parsedDate = new Date(trimmed);
                  if (!isNaN(parsedDate.getTime())) {
                    const year = parsedDate.getFullYear();
                    if (year >= 2000 && year <= 2100) {
                      const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
                      const day = String(parsedDate.getDate()).padStart(2, '0');
                      return `${year}-${month}-${day}`;
                    }
                  }
                }
                return "";
              }
              if (typeof value === "number") {
                try {
                  const excelEpoch = new Date(1900, 0, 1);
                  const days = Math.floor(value) - 2;
                  const date = new Date(excelEpoch.getTime() + days * 24 * 60 * 60 * 1000);
                  const year = date.getFullYear();
                  if (year >= 2000 && year <= 2100) {
                    const month = String(date.getMonth() + 1).padStart(2, '0');
                    const day = String(date.getDate()).padStart(2, '0');
                    return `${year}-${month}-${day}`;
                  }
                } catch (e) {
                  return "";
                }
              }
              return "";
            };
            
            newRow.Start = formatExcelDate(newRow.Start);
            newRow.Ende = formatExcelDate(newRow.Ende);
            newRow.LetzteInspektion = formatExcelDate(newRow.LetzteInspektion);

            // WICHTIG: Ensure Kunde is set (aus Vorname + Nachname, falls Kunde nicht vorhanden)
            // Dies ist wichtig, damit der vollständige Name angezeigt wird
            if (!newRow.Kunde || newRow.Kunde.trim() === "") {
              if (newRow.Vorname && newRow.Nachname) {
                newRow.Kunde = `${newRow.Vorname} ${newRow.Nachname}`.trim();
              } else if (newRow.Vorname) {
                newRow.Kunde = newRow.Vorname.trim();
              } else if (newRow.Nachname) {
                newRow.Kunde = newRow.Nachname.trim();
              }
            }
            
            // Debug: Zeige erste 3 Zeilen zur Kontrolle
            if (rowIndex <= 3) {
              console.log(`🔍 Zeile ${rowIndex + 1}: Kunde="${newRow.Kunde}", Vorname="${newRow.Vorname}", Nachname="${newRow.Nachname}", Ort="${newRow.Ort}", PLZ="${newRow.PLZ}"`);
            }
            
            // Normalisiere ServiceBudget (wie bei Jobrad)
            const normalizedBudget = normalizeServiceBudget(newRow.ServiceBudget);
            newRow.ServiceBudget = normalizedBudget.display;

            // WICHTIG: Status und Historie NICHT setzen beim Import
            // Diese werden nur gesetzt, wenn sie explizit in der Excel vorhanden sind
            // Ansonsten bleiben bestehende Werte erhalten (wichtig für Status-Updates)

            rows.push(newRow);
          }
          return rows;
        };

        // Übergebe Header-Zeile separat, damit sie nicht als Datenzeile interpretiert wird
        console.log("📋 Parse Bikeleasing-Daten...");
        const parsedData = parseBikeleasing(data.slice(1), data[0]); // Skip header row, übergebe Header separat
        
        console.log(`📊 Geparste Datensätze: ${parsedData.length}`);
        
        if (parsedData.length === 0) {
          console.error("❌❌❌ KRITISCH: Keine Daten aus Excel geparst!");
          console.error("   Header:", data[0]);
          console.error("   Erste Datenzeile:", data[1]);
          return;
        }
        
        // Zeige erste 3 Datensätze zur Kontrolle
        const firstThree = parsedData.slice(0, 3).map(d => ({
          OrderID: d.OrderID,
          Kunde: d.Kunde,
          Anbieter: d.Anbieter,
          Vorname: d.Vorname,
          Nachname: d.Nachname
        }));
        console.log("📋 Erste 3 geparste Datensätze:", firstThree);
        
        // Prüfe ob Anbieter-Feld korrekt gesetzt ist
        const anbieterCheck = parsedData.filter(d => d.Anbieter && d.Anbieter === "Bikeleasing Service").length;
        console.log(`🔍 Anbieter-Prüfung: ${anbieterCheck} von ${parsedData.length} Datensätzen haben Anbieter="Bikeleasing Service"`);
        
        // Prüfe ob OrderIDs vorhanden sind
        const withOrderID = parsedData.filter(d => d.OrderID && d.OrderID.trim() !== "");
        console.log(`📊 Datensätze mit OrderID: ${withOrderID.length} von ${parsedData.length}`);
        
        if (withOrderID.length === 0) {
          console.error("❌❌❌ KRITISCH: KEINE Datensätze mit OrderID gefunden!");
          console.error("   Bitte prüfen Sie die Excel-Datei-Struktur.");
          console.error("   Verfügbare Header:", data[0]);
          console.error("   Erste Datenzeile:", data[1]);
          return;
        }
        
        console.log(`📤📤📤 STARTE IMPORT VON ${withOrderID.length} BIKELEASING-VERTRÄGEN...`);
        
        // WICHTIG: bulkUpsert ist jetzt async und wartet auf Backend-Synchronisation
        // Es fügt neue Verträge hinzu und aktualisiert existierende (basierend auf OrderID)
        try {
          console.log(`   → Rufe bulkUpsert auf...`);
          await bulkUpsert(withOrderID);
          console.log(`   ✅ bulkUpsert abgeschlossen`);
          
          // Warte länger, damit Backend alle Daten verarbeitet hat
          const waitTime = withOrderID.length > 200 ? 8000 : 5000;
          console.log(`   → Warte ${waitTime}ms auf Backend-Verarbeitung...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          
          // Verifikation: Prüfe ob Daten wirklich im Backend sind
          console.log(`   → Prüfe Backend-Daten...`);
          const datasets = await api.getDatasets();
          const bikeleasingCount = datasets.filter(d => 
            d.anbieter && (
              d.anbieter.toLowerCase().includes("bikeleasing") || 
              d.anbieter.toLowerCase().includes("businessbike") ||
              d.anbieter === "Bikeleasing Service" ||
              d.anbieter === "Businessbike"
            )
          ).length;
          
          console.log(`   → Backend hat jetzt ${datasets.length} Gesamt-Datensätze`);
          console.log(`   → Davon Bikeleasing/Businessbike: ${bikeleasingCount}`);
          
          if (bikeleasingCount > 0) {
            console.log(`✅✅✅ BIKELEASING-IMPORT ERFOLGREICH!`);
            console.log(`   ✅ ${bikeleasingCount} Bikeleasing/Businessbike Datensätze jetzt im Backend`);
            console.log(`   ✅ ${withOrderID.length} Verträge verarbeitet`);
          } else {
            console.error(`❌❌❌ FEHLER: Import durchgeführt, aber KEINE Daten im Backend!`);
            console.error(`   → Bitte prüfen Sie die Backend-Logs für Fehler`);
          }
          
        } catch (bulkErr) {
          console.error(`❌❌❌ FEHLER BEIM IMPORT:`, bulkErr);
          console.error(`   Fehler-Details:`, bulkErr.message);
          console.error(`   Stack:`, bulkErr.stack);
          throw bulkErr;
        }
      } catch (error) {
        console.error('❌ Fehler beim Auto-Import von Bikeleasing.xlsx:', error);
        console.error('   Fehler-Typ:', error.name);
        console.error('   Fehler-Message:', error.message);
        console.error('   Fehler-Stack:', error.stack);
        
        // Prüfe ob es ein Datei-Problem ist
        if (error.message?.includes('Invalid HTML') || error.message?.includes('<table>')) {
          console.error('   ⚠️ PROBLEM: Datei wird als HTML statt Excel erkannt!');
          console.error('   → Prüfen Sie, ob Bikeleasing.xlsx im frontend/public/ Ordner liegt');
          console.error('   → Prüfen Sie, ob die Datei wirklich eine Excel-Datei ist');
        }
      }
    };

  // WICHTIG: Bikeleasing-Import wird jetzt von autoImportJobrad aufgerufen
  // Kein separates useEffect mehr, um doppelte Imports zu vermeiden

  // Auto-Import von Deutsche Dienstrad Bestellungen - wird nach Bikeleasing aufgerufen
  const autoImportDeutscheDienstrad = async () => {
    try {
      const filePath = '/DeutscheDienstrad_Bestellungen.csv';
      
      console.log(`🔍 Prüfe DeutscheDienstrad_Bestellungen.csv...`);
      const response = await fetch(filePath);
      
      if (!response.ok) {
        console.log(`ℹ️ DeutscheDienstrad_Bestellungen.csv nicht gefunden (Status: ${response.status}) - überspringe Auto-Import`);
        return;
      }

      // Prüfe ob bereits Deutsche Dienstrad Daten vorhanden sind
      let shouldImport = true;
      try {
        const existingDatasets = await api.getDatasets();
        console.log(`🔍 Prüfe Backend: ${existingDatasets.length} Gesamt-Datensätze gefunden`);
        
        const ddCount = existingDatasets.filter(d => 
          d.anbieter && (
            d.anbieter.toLowerCase().includes("deutsche") || 
            d.anbieter.toLowerCase().includes("dienstrad") ||
            d.anbieter === "Deutsche Dienstrad"
          )
        ).length;
        
        console.log(`🔍 Deutsche Dienstrad-Datensätze im Backend: ${ddCount}`);
        
        // Wenn bereits Daten vorhanden sind, überspringe Import
        if (ddCount >= 50) {
          console.log(`✅ Backend enthält bereits ${ddCount} Deutsche Dienstrad-Datensätze – Import nicht nötig`);
          shouldImport = false;
        }
      } catch (backendCheckError) {
        console.warn("⚠️ Konnte Backend nicht prüfen, führe Import durch:", backendCheckError);
        shouldImport = true;
      }
      
      if (!shouldImport) {
        console.log('⏭️ Import wird übersprungen - genug Daten bereits vorhanden');
        return;
      }

      console.log('📥📥📥 STARTE DEUTSCHE DIENSTRAD-IMPORT...');

      // Lade CSV-Datei
      const csvText = await response.text();
      const lines = csvText.split('\n').filter(line => line.trim());
      
      // Entferne sep=; Zeile falls vorhanden
      if (lines[0] && lines[0].startsWith('sep=')) {
        lines.shift();
      }
      
      // Parse CSV - verbesserte Version die Anführungszeichen korrekt behandelt
      const parseCSVLine = (line) => {
        const values = [];
        let current = '';
        let inQuotes = false;
        
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"') {
            // Prüfe ob es ein escaped quote ist ("")
            if (i + 1 < line.length && line[i + 1] === '"') {
              current += '"';
              i++; // Überspringe nächstes "
            } else {
              inQuotes = !inQuotes;
            }
          } else if (char === ';' && !inQuotes) {
            values.push(current.trim());
            current = '';
          } else {
            current += char;
          }
        }
        values.push(current.trim());
        return values;
      };
      
      const data = lines.map(parseCSVLine);
      const headerRow = data[0] || [];
      
      console.log(`📋 Header:`, headerRow);
      console.log(`📊 Anzahl Zeilen: ${data.length}`);
      
      // Verwende den ImportModal-Parser für Deutsche Dienstrad
      // Lade die parseDeutscheDienstrad Funktion aus ImportModal
      // Für jetzt: Einfacher Parser direkt hier
      const parsedData = [];
      
      for (let rowIndex = 1; rowIndex < data.length; rowIndex++) {
        const row = data[rowIndex];
        if (!row || row.length === 0) continue;
        
        const getValue = (colName) => {
          const idx = headerRow.findIndex(h => 
            String(h || "").toLowerCase().includes(colName.toLowerCase())
          );
          return idx >= 0 ? String(row[idx] || "").trim() : "";
        };
        
        const draNr = getValue("dra-nr");
        const vorname = getValue("mitarbeiter-vorname");
        const nachname = getValue("mitarbeiter-nachname");
        const firma = getValue("firma");
        const marke = getValue("marke");
        const modell = getValue("modell");
        const rahmennummer = getValue("rahmennummer");
        const datum = getValue("datum");
        
        // Prüfe auch nach möglichen Enddatum-Spalten
        const enddatum = getValue("enddatum") || getValue("leasingende") || getValue("vertragsende") || getValue("ende");
        
        if (!draNr && !vorname && !nachname) continue; // Überspringe leere Zeilen
        
        // Parse Startdatum - unterstützt verschiedene Formate
        let startDate = "";
        if (datum) {
          const datumStr = String(datum).trim();
          
          // Debug: Zeige rohes Datum (nur erste 3 Zeilen)
          if (rowIndex <= 3) {
            console.log(`🔍 Zeile ${rowIndex}: Rohes Datum: "${datumStr}"`);
          }
          
          // Format 1: ISO-Format "2025-11-20" oder "2025-11-20T23:00:00.000000Z"
          if (/^\d{4}-\d{2}-\d{2}/.test(datumStr)) {
            startDate = datumStr.split('T')[0];
            if (rowIndex <= 3) {
              console.log(`   → ISO-Format erkannt: ${startDate}`);
            }
          }
          // Format 2: DE-Format "2.9.2025" oder "02.09.2025" (Tag.Monat.Jahr)
          else if (/^\d{1,2}\.\d{1,2}\.\d{4}/.test(datumStr)) {
            const match = datumStr.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
            if (match) {
              const day = match[1].padStart(2, '0');
              const month = match[2].padStart(2, '0');
              const year = match[3];
              startDate = `${year}-${month}-${day}`;
              if (rowIndex <= 3) {
                console.log(`   → DE-Format erkannt: ${datumStr} → ${startDate}`);
              }
            }
          }
          // Format 3: Versuche als Date zu parsen
          else {
            const parsed = new Date(datumStr);
            if (!isNaN(parsed.getTime())) {
              const year = parsed.getFullYear();
              const month = String(parsed.getMonth() + 1).padStart(2, '0');
              const day = String(parsed.getDate()).padStart(2, '0');
              if (year >= 2000 && year <= 2100) {
                startDate = `${year}-${month}-${day}`;
                if (rowIndex <= 3) {
                  console.log(`   → Date-Parse erkannt: ${datumStr} → ${startDate}`);
                }
              }
            } else {
              if (rowIndex <= 3) {
                console.warn(`   ⚠️ Konnte Datum nicht parsen: "${datumStr}"`);
              }
            }
          }
        }
        
        // Berechne Enddatum: Start + 3 Jahre (Standard-Leasinglaufzeit)
        let endDate = "";
        if (startDate) {
          const start = new Date(startDate + "T00:00:00"); // Füge Zeit hinzu für korrekte Parsing
          if (!isNaN(start.getTime())) {
            const end = new Date(start);
            end.setFullYear(end.getFullYear() + 3); // +3 Jahre
            endDate = end.toISOString().split('T')[0];
            
            // Debug: Zeige Berechnung (nur erste 3 Zeilen)
            if (rowIndex <= 3) {
              console.log(`   → Enddatum berechnet: ${startDate} + 3 Jahre = ${endDate}`);
            }
          } else {
            if (rowIndex <= 3) {
              console.warn(`   ⚠️ Konnte Startdatum nicht parsen für Enddatum-Berechnung: "${startDate}"`);
            }
          }
        }
        
        // Falls Enddatum explizit vorhanden ist, verwende das
        if (enddatum) {
          const endDateStr = enddatum.split('T')[0];
          if (/^\d{4}-\d{2}-\d{2}$/.test(endDateStr)) {
            endDate = endDateStr;
            if (rowIndex <= 3) {
              console.log(`   → Explizites Enddatum verwendet: ${endDate}`);
            }
          }
        }
        
        // Stelle sicher, dass Daten im ISO-Format sind (YYYY-MM-DD)
        const normalizeDate = (dateStr) => {
          if (!dateStr) return "";
          const str = String(dateStr).trim();
          
          // Bereits ISO-Format?
          if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
            return str;
          }
          
          // DE-Format? "12.10.2025" → "2025-10-12"
          const deMatch = str.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
          if (deMatch) {
            const day = deMatch[1].padStart(2, '0');
            const month = deMatch[2].padStart(2, '0');
            const year = deMatch[3];
            return `${year}-${month}-${day}`;
          }
          
          // Versuche als Date zu parsen
          const parsed = new Date(str);
          if (!isNaN(parsed.getTime())) {
            const year = parsed.getFullYear();
            const month = String(parsed.getMonth() + 1).padStart(2, '0');
            const day = String(parsed.getDate()).padStart(2, '0');
            if (year >= 2000 && year <= 2100) {
              return `${year}-${month}-${day}`;
            }
          }
          
          return "";
        };
        
        const normalizedStart = normalizeDate(startDate);
        const normalizedEnd = normalizeDate(endDate);
        
        const newRow = {
          OrderID: draNr || `DD-${rowIndex}`,
          Vorname: vorname,
          Nachname: nachname,
          Kunde: `${vorname} ${nachname}`.trim(),
          Unternehmen: firma,
          Marke: marke,
          Produkt: modell,
          Rahmennummer: rahmennummer,
          Anbieter: "Deutsche Dienstrad",
          Start: normalizedStart, // Immer ISO-Format (YYYY-MM-DD)
          Ende: normalizedEnd, // Immer ISO-Format (YYYY-MM-DD)
          Status: "Nicht kontaktiert",
          Historie: [],
        };
        
        // Debug: Zeige finales Ergebnis (nur erste 3 Zeilen)
        if (rowIndex <= 3) {
          console.log(`   ✅ Final: Start="${newRow.Start}", Ende="${newRow.Ende}"`);
          console.log(`   → Start normalisiert: "${startDate}" → "${normalizedStart}"`);
          console.log(`   → Ende normalisiert: "${endDate}" → "${normalizedEnd}"`);
        }
        
        parsedData.push(newRow);
      }
      
      console.log(`📊 Geparste Daten: ${parsedData.length} Verträge`);
      
      if (parsedData.length > 0) {
        // Lade Warenwirtschaftsdatei für Ergänzung
        try {
          const wwResponse = await fetch('/wecycle_umsatz_leasingDD.csv');
          if (wwResponse.ok) {
            const wwText = await wwResponse.text();
            const wwLines = wwText.split('\n').filter(line => line.trim());
            if (wwLines[0] && wwLines[0].startsWith('sep=')) {
              wwLines.shift();
            }
            
            const wwData = {};
            const wwHeader = wwLines[0]?.split(';').map(h => h.replace(/"/g, '').trim()) || [];
            
            for (let i = 1; i < wwLines.length; i++) {
              const values = wwLines[i].split(';').map(v => v.replace(/^"|"$/g, '').trim());
              const wwRow = {};
              wwHeader.forEach((h, idx) => {
                wwRow[h] = values[idx] || '';
              });
              
              const rahmennummer = (wwRow['Rahmennummer'] || '').trim();
              const vorname = (wwRow['L-Vorname'] || '').trim();
              const nachname = (wwRow['L-Name'] || '').trim();
              
              if (rahmennummer) {
                wwData[rahmennummer] = {
                  Telefon: (wwRow['R-Tel.'] || wwRow['L-Tel'] || '').trim(),
                  Email: (wwRow['E-Mail'] || '').trim(),
                  PLZ: (wwRow['L-PLZ'] || '').trim(),
                  Ort: (wwRow['L-Ort'] || '').trim(),
                  Straße: (wwRow['L-Str'] || '').trim(),
                };
              }
              
              // Auch Index über Name
              if (vorname || nachname) {
                const nameKey = `${vorname} ${nachname}`.trim().toLowerCase();
                if (nameKey) {
                  wwData[`name:${nameKey}`] = {
                    Telefon: (wwRow['R-Tel.'] || wwRow['L-Tel'] || '').trim(),
                    Email: (wwRow['E-Mail'] || '').trim(),
                    PLZ: (wwRow['L-PLZ'] || '').trim(),
                    Ort: (wwRow['L-Ort'] || '').trim(),
                    Straße: (wwRow['L-Str'] || '').trim(),
                  };
                }
              }
            }
            
            // Ergänze Daten
            let matchesFound = 0;
            parsedData.forEach(row => {
              let matched = null;
              
              // Versuche Match über Rahmennummer
              if (row.Rahmennummer && wwData[row.Rahmennummer]) {
                matched = wwData[row.Rahmennummer];
                matchesFound++;
              }
              
              // Versuche Match über Name
              if (!matched && row.Kunde) {
                const nameKey = `name:${row.Kunde.toLowerCase()}`;
                if (wwData[nameKey]) {
                  matched = wwData[nameKey];
                  matchesFound++;
                }
              }
              
              // Ergänze Daten
              if (matched) {
                if (!row.Telefon && matched.Telefon) row.Telefon = matched.Telefon;
                if (!row.Email && matched.Email) row.Email = matched.Email;
                if (!row.PLZ && matched.PLZ) row.PLZ = matched.PLZ;
                if (!row.Ort && matched.Ort) row.Ort = matched.Ort;
              }
            });
            
            console.log(`✅ ${matchesFound} von ${parsedData.length} Verträgen mit Warenwirtschaftsdaten ergänzt`);
          }
        } catch (wwErr) {
          console.warn("⚠️ Konnte Warenwirtschaftsdatei nicht laden:", wwErr);
        }
        
        console.log(`📤 Starte Import von ${parsedData.length} Deutsche Dienstrad-Verträgen...`);
        await bulkUpsert(parsedData);
        
        const waitTime = parsedData.length > 200 ? 8000 : 5000;
        console.log(`   → Warte ${waitTime}ms auf Backend-Verarbeitung...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
        
        // WICHTIG: localStorage wird NICHT verwendet
        console.log(`✅✅✅ DEUTSCHE DIENSTRAD-IMPORT ERFOLGREICH!`);
        console.log(`   ✅ ${parsedData.length} Verträge verarbeitet`);
      }
    } catch (error) {
      console.error('❌ Fehler beim Auto-Import von DeutscheDienstrad_Bestellungen.csv:', error);
    }
  };

  // Auto-Import von Eurorad.xlsx - DIREKTER IMPORT INS BACKEND
  const autoImportEurorad = async (forceImport = false) => {
    try {
      const filePath = '/Eurorad.xlsx';
      
      console.log(`🔍🔍🔍 STARTE EURORAD-IMPORT (DIREKT INS BACKEND)...`);
      const response = await fetch(filePath);
      
      if (!response.ok) {
        console.error(`❌ Eurorad.xlsx nicht gefunden (Status: ${response.status})`);
        alert(`❌ Eurorad.xlsx nicht gefunden!\n\nBitte stellen Sie sicher, dass die Datei im Ordner "frontend/public/" liegt.`);
        return;
      }
      
      console.log(`✅ Datei gefunden, starte Parsing...`);

      // Prüfe ob bereits Eurorad Daten vorhanden sind (nur wenn nicht forciert)
      let shouldImport = true;
      if (!forceImport) {
        try {
          const existingDatasets = await api.getDatasets();
          const euroradCount = existingDatasets.filter(d => 
            d.anbieter && (
              d.anbieter.toLowerCase().includes("eurorad") ||
              d.anbieter === "Eurorad"
            )
          ).length;
          
          console.log(`🔍 Eurorad-Datensätze im Backend: ${euroradCount}`);
          
          // WICHTIG: Nur wenn mindestens 100 Datensätze vorhanden sind, ist der Import vollständig
          // Die Datei hat 146 Zeilen, also sollten mindestens 100 importiert sein
          if (euroradCount >= 100) {
            console.log(`✅ Backend enthält bereits ${euroradCount} Eurorad-Datensätze – Import nicht nötig`);
            shouldImport = false;
          } else {
            console.log(`⚠️ Nur ${euroradCount} Eurorad-Datensätze gefunden (erwartet: ~146) – Import wird durchgeführt`);
          }
        } catch (backendCheckError) {
          console.warn("⚠️ Konnte Backend nicht prüfen, führe Import durch:", backendCheckError);
          shouldImport = true;
        }
        
        if (!shouldImport) {
          console.log('⏭️ Import wird übersprungen - genug Daten bereits vorhanden');
          return;
        }
      } else {
        console.log('🔄 Import wird forciert (manueller Aufruf)');
      }

      console.log('📥📥📥 STARTE EURORAD-IMPORT...');

      // Lade Excel-Datei
      const arrayBuffer = await response.arrayBuffer();
      const XLSX = await import('xlsx');
      const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: 'array' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: "" });
      
      console.log(`📋 Header:`, data[0]);
      console.log(`📊 Anzahl Zeilen: ${data.length}`);
      
      // Verwende flexiblen Parser
      const parsedData = [];
      const headerRow = data[0] || [];
      
      const findColumnIndex = (searchTerms) => {
        for (let i = 0; i < headerRow.length; i++) {
          const headerValue = String(headerRow[i] || "").toLowerCase().trim();
          for (const term of searchTerms) {
            if (headerValue.includes(term.toLowerCase())) {
              return i;
            }
          }
        }
        return -1;
      };
      
      const colIndices = {
        auftrag: findColumnIndex(["antragsnummer", "auftrag", "order", "orderid", "bestellnummer", "vertragsnummer", "vertrag", "nr", "nummer", "agl vertragsnummer"]),
        kunde: findColumnIndex(["vor- und nachname", "vor und nachname", "kunde", "name", "kundenname", "nachname"]),
        modell: findColumnIndex(["fahrradmodell", "modell", "produkt", "model", "fahrrad", "bike", "artikel"]),
        start: findColumnIndex(["leasingbeginn", "datum genehmigung", "genehmigung", "start", "beginn", "vertragsbeginn", "datum", "bestelldatum"]),
        ende: findColumnIndex(["leasingende", "datum leasingende", "leasing ende", "ende", "enddatum", "vertragsende", "laufzeitende"]),
        inspektion: findColumnIndex(["datum letzter inspektion", "inspektion", "letzter inspektion", "letzte inspektion"]),
        serviceBudget: findColumnIndex(["anzahl offene services", "offenes budget", "service budget", "service-budget", "service_budget", "anzahl offene services / offenes budget", "offene services", "services", "service", "budget"]),
        kundennummer: findColumnIndex(["personalnummer", "kundennummer", "kdnr", "kunden-nr", "kundennr", "kunde portalnummer"]),
        vorname: findColumnIndex(["vorname", "vname"]),
        nachname: findColumnIndex(["nachname", "nname"]),
        ort: findColumnIndex(["stadt", "ort", "wohnort"]),
        plz: findColumnIndex(["postleitzahl", "plz", "postleitz"]),
        telefon: findColumnIndex(["telefon", "mobiltelefon", "tel", "phone", "telefonnummer", "rufnummer"]), // WICHTIG: Telefon zuerst (Spalte 34 = AH)!
        email: findColumnIndex(["e-mail-adresse mitarbeitende", "e-mail", "email", "mail"]),
        leasingrate: findColumnIndex(["monatl. leasingrate (netto)", "gesamtrate monatlich (netto)", "leasingrate", "rate", "monatlich", "monatsrate", "miete"]),
        rahmennummer: findColumnIndex(["rahmennummer", "rahmen", "rahmen-nr", "rahmen nr"]),
        unternehmen: findColumnIndex(["kunde firmenname", "unternehmen", "firma", "company"]),
        marke: findColumnIndex(["hersteller", "marke", "brand"]),
        fahrradtyp: findColumnIndex(["fahrradtyp", "typ", "bike type", "radtyp"]),
        status: findColumnIndex(["status der überlassungsvereinbarung", "status"]), // WICHTIG: Status der Überlassungsvereinbarung zuerst!
      };
      
      console.log("🔍 Eurorad: Gefundene Spalten-Indizes:", colIndices);
      
      // Debug: Zeige Header für wichtige Spalten
      console.log("🔍 Header-Check für wichtige Spalten:");
      console.log(`   Modell (Index ${colIndices.modell}): "${colIndices.modell >= 0 ? headerRow[colIndices.modell] : 'NICHT GEFUNDEN'}"`);
      console.log(`   Telefon (Index ${colIndices.telefon}): "${colIndices.telefon >= 0 ? headerRow[colIndices.telefon] : 'NICHT GEFUNDEN'}"`);
      
      // Prüfe auch direkt nach Mobiltelefon
      const mobiltelefonIndex = headerRow.findIndex(h => String(h || "").toLowerCase().includes('mobiltelefon'));
      console.log(`   Mobiltelefon (Index ${mobiltelefonIndex}): "${mobiltelefonIndex >= 0 ? headerRow[mobiltelefonIndex] : 'NICHT GEFUNDEN'}"`);
      
      // Prüfe auch direkt nach Fahrradmodell
      const fahrradmodellIndex = headerRow.findIndex(h => String(h || "").toLowerCase().includes('fahrradmodell'));
      console.log(`   Fahrradmodell (Index ${fahrradmodellIndex}): "${fahrradmodellIndex >= 0 ? headerRow[fahrradmodellIndex] : 'NICHT GEFUNDEN'}"`);
      
      // Falls Spalten nicht gefunden wurden, verwende direkte Indizes
      if (colIndices.modell === -1 && fahrradmodellIndex >= 0) {
        console.log(`   ⚠️ Modell nicht gefunden, verwende direkten Index ${fahrradmodellIndex}`);
        colIndices.modell = fahrradmodellIndex;
      }
      
      if (colIndices.telefon === -1 && mobiltelefonIndex >= 0) {
        console.log(`   ⚠️ Telefon nicht gefunden, verwende direkten Index ${mobiltelefonIndex}`);
        colIndices.telefon = mobiltelefonIndex;
      }
      
      // Format Excel-Datum
      const formatExcelDate = (value) => {
        if (!value && value !== 0) return "";
        
        if (value instanceof Date) {
          if (isNaN(value.getTime())) return "";
          const year = value.getFullYear();
          const month = String(value.getMonth() + 1).padStart(2, '0');
          const day = String(value.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
        }
        
        if (typeof value === "string") {
          const trimmed = value.trim();
          if (!trimmed) return "";
          
          // ISO-Format: "2023-10-28" oder "2023-10-28T00:00:00"
          if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
            return trimmed.split('T')[0];
          }
          
          // DE-Format: "21.07.2025" oder "1.1.2001"
          const deMatch = trimmed.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
          if (deMatch) {
            const day = deMatch[1].padStart(2, '0');
            const month = deMatch[2].padStart(2, '0');
            const year = deMatch[3];
            if (parseInt(year) >= 2000 && parseInt(year) <= 2100) {
              return `${year}-${month}-${day}`;
            }
          }
          
          // Versuche als Date zu parsen
          const parsedDate = new Date(trimmed);
          if (!isNaN(parsedDate.getTime())) {
            const year = parsedDate.getFullYear();
            if (year >= 2000 && year <= 2100) {
              const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
              const day = String(parsedDate.getDate()).padStart(2, '0');
              return `${year}-${month}-${day}`;
            }
          }
        }
        
        if (typeof value === "number") {
          try {
            const excelEpoch = new Date(1900, 0, 1);
            const days = Math.floor(value) - 2;
            const date = new Date(excelEpoch.getTime() + days * 24 * 60 * 60 * 1000);
            const year = date.getFullYear();
            if (year >= 2000 && year <= 2100) {
              const month = String(date.getMonth() + 1).padStart(2, '0');
              const day = String(date.getDate()).padStart(2, '0');
              return `${year}-${month}-${day}`;
            }
          } catch (e) {
            return "";
          }
        }
        
        return "";
      };
      
      // Verarbeite Datenzeilen
      let skippedRows = 0;
      let processedRows = 0;
      
      for (let rowIndex = 1; rowIndex < data.length; rowIndex++) {
        const row = data[rowIndex];
        if (!row || row.length === 0) {
          skippedRows++;
          continue;
        }
        
        const newRow = {};
        
        // WICHTIG: OrderID MUSS die Antragsnummer sein (Spalte 24 = Index 23)!
        // Prüfe zuerst direkt Index 23 (Spalte 24 = "Antragsnummer")
        let auftragValue = "";
        if (row.length > 23) {
          auftragValue = String(row[23] || "").trim();
        }
        
        // Falls leer, versuche Header-basierte Suche
        if (!auftragValue || auftragValue === "" || auftragValue === "None") {
          const antragsnummerIndex = headerRow.findIndex(h => {
            const hStr = String(h || "").toLowerCase().trim();
            return hStr === "antragsnummer" || hStr.includes("antragsnummer");
          });
          
          if (antragsnummerIndex >= 0 && row.length > antragsnummerIndex) {
            auftragValue = String(row[antragsnummerIndex] || "").trim();
          } else if (colIndices.auftrag >= 0 && row.length > colIndices.auftrag) {
            auftragValue = String(row[colIndices.auftrag] || "").trim();
          }
        }
        
        // OrderID MUSS Antragsnummer sein - kein Fallback auf Name!
        if (auftragValue && auftragValue !== "") {
          newRow.OrderID = auftragValue;
        } else {
          // Nur wenn wirklich keine Antragsnummer vorhanden, verwende Rahmennummer
          const rahmennr = colIndices.rahmennummer >= 0 ? String(row[colIndices.rahmennummer] || "").trim() : "";
          if (rahmennr && rahmennr !== "" && rahmennr !== "#") {
            const cleanRahmen = rahmennr.replace(/^#+/, "");
            newRow.OrderID = `EUR-${cleanRahmen}`;
          } else {
            // Letzter Fallback: Zeilenindex
            newRow.OrderID = `EUR-ROW-${rowIndex}`;
            if (rowIndex <= 10) {
              console.warn(`⚠️ Zeile ${rowIndex + 1}: Keine Antragsnummer und keine Rahmennummer, verwende: ${newRow.OrderID}`);
            }
          }
        }
        
        // Prüfe ob Zeile leer ist
        let vorname = colIndices.vorname >= 0 ? String(row[colIndices.vorname] || "").trim() : "";
        let nachname = colIndices.nachname >= 0 ? String(row[colIndices.nachname] || "").trim() : "";
        const rahmennummer = colIndices.rahmennummer >= 0 ? String(row[colIndices.rahmennummer] || "").trim() : "";
        
        // Überspringe nur wenn wirklich ALLES fehlt
        if (!newRow.OrderID || newRow.OrderID.startsWith("EUR-ROW-")) {
          if (!vorname && !nachname && !rahmennummer) {
            skippedRows++;
            if (rowIndex <= 10) {
              console.log(`⏭️ Zeile ${rowIndex + 1} übersprungen (komplett leer)`);
            }
            continue;
          }
        }
        
        processedRows++;
        
        // Setze Vorname und Nachname - verwende direkte Indizes
        // Spalte 2 = Index 1 (Vorname), Spalte 3 = Index 2 (Nachname)
        if (row.length > 1) {
          const vornameDirect = String(row[1] || "").trim();
          if (vornameDirect && vornameDirect !== "None") {
            newRow.Vorname = vornameDirect;
            vorname = vornameDirect;
          }
        }
        if (row.length > 2) {
          const nachnameDirect = String(row[2] || "").trim();
          if (nachnameDirect && nachnameDirect !== "None") {
            newRow.Nachname = nachnameDirect;
            nachname = nachnameDirect;
          }
        }
        
        // Fallback auf Header-basierte Suche
        if (!newRow.Vorname && colIndices.vorname >= 0 && row.length > colIndices.vorname) {
          const v = String(row[colIndices.vorname] || "").trim();
          if (v && v !== "None") {
            newRow.Vorname = v;
            vorname = v;
          }
        }
        if (!newRow.Nachname && colIndices.nachname >= 0 && row.length > colIndices.nachname) {
          const n = String(row[colIndices.nachname] || "").trim();
          if (n && n !== "None") {
            newRow.Nachname = n;
            nachname = n;
          }
        }
        
        // Setze Kunde aus Vorname + Nachname (wichtig für Eurorad)
        if (newRow.Vorname || newRow.Nachname) {
          newRow.Kunde = `${newRow.Vorname || ""} ${newRow.Nachname || ""}`.trim();
        } else if (colIndices.kunde >= 0 && row.length > colIndices.kunde) {
          newRow.Kunde = String(row[colIndices.kunde] || "").trim();
        }
        
        // WICHTIG: Produkt = Fahrradmodell (Spalte 14 = Index 13), NICHT Fahrradtyp!
        // TEST BESTÄTIGT: Spalte 14 hat "Fahrradmodell"
        // Prüfe zuerst direkt Index 13 (Spalte 14 = "Fahrradmodell")
        let modellValue = "";
        if (row.length > 13 && row[13] !== undefined && row[13] !== null) {
          modellValue = String(row[13]).trim();
        }
        
        // Falls leer oder "None", versuche Header-basierte Suche
        if ((!modellValue || modellValue === "None" || modellValue === "null") && colIndices.modell >= 0 && row.length > colIndices.modell) {
          const headerValue = String(row[colIndices.modell] || "").trim();
          if (headerValue && headerValue !== "None" && headerValue !== "null") {
            modellValue = headerValue;
          }
        }
        
        // Setze Produkt IMMER wenn Fahrradmodell vorhanden
        if (modellValue && modellValue !== "" && modellValue !== "None" && modellValue !== "null") {
          newRow.Produkt = modellValue;
        }
        
        // Fahrradtyp separat (Spalte 11) - NICHT als Produkt verwenden!
        if (colIndices.fahrradtyp >= 0) {
          const fahrradtypValue = String(row[colIndices.fahrradtyp] || "").trim();
          if (fahrradtypValue) {
            newRow.Fahrradtyp = fahrradtypValue;
          }
        }
        
        // Debug: Zeige erste 3 Zeilen zur Kontrolle
        if (rowIndex <= 3) {
          console.log(`🔍 Zeile ${rowIndex + 1} Parsing:`, {
            auftrag: newRow.OrderID,
            fahrradmodellIndex: fahrradmodellIndex,
            modellValue: modellValue,
            produkt: newRow.Produkt,
            fahrradtyp: newRow.Fahrradtyp,
            telefonIndex: colIndices.telefon,
            telefonValue: colIndices.telefon >= 0 ? String(row[colIndices.telefon] || "").trim() : "NICHT GEFUNDEN",
            telefon: newRow.Telefon
          });
        }
        
        
        // PLZ und Ort - verwende direkte Spalten (31 und 32)
        const plzIndex = headerRow.findIndex(h => {
          const hStr = String(h || "").toLowerCase().trim();
          return hStr === "postleitzahl" || hStr.includes("postleitzahl");
        });
        const stadtIndex = headerRow.findIndex(h => {
          const hStr = String(h || "").toLowerCase().trim();
          return hStr === "stadt";
        });
        
        // PLZ (Spalte 31)
        if (plzIndex >= 0) {
          const plzValue = row[plzIndex];
          const plzStr = String(plzValue || "").trim();
          if (plzStr) {
            newRow.PLZ = plzStr.replace(/,\s*00$/, "").replace(/\.0+$/, "").replace(/\s+/g, "");
          }
        } else if (colIndices.plz >= 0) {
          const plzValue = row[colIndices.plz];
          const plzStr = String(plzValue || "").trim();
          if (plzStr) {
            newRow.PLZ = plzStr.replace(/,\s*00$/, "").replace(/\.0+$/, "").replace(/\s+/g, "");
          }
        }
        
        // Stadt (Spalte 32)
        if (stadtIndex >= 0) {
          const stadtValue = String(row[stadtIndex] || "").trim();
          if (stadtValue) {
            // Prüfe ob PLZ im Stadt-Feld ist (z.B. "66571 8" oder "66571 Eppelborn")
            const stadtParts = stadtValue.split(/\s+/);
            if (stadtParts.length > 1 && /^\d{5}$/.test(stadtParts[0])) {
              // Erster Teil ist PLZ
              if (!newRow.PLZ) {
                newRow.PLZ = stadtParts[0];
              }
              newRow.Ort = stadtParts.slice(1).join(" ");
            } else {
              newRow.Ort = stadtValue;
            }
          }
        } else if (colIndices.ort >= 0) {
          const ortValue = String(row[colIndices.ort] || "").trim();
          if (ortValue) {
            const ortParts = ortValue.split(/\s+/);
            if (ortParts.length > 1 && /^\d{5}$/.test(ortParts[0])) {
              if (!newRow.PLZ) {
                newRow.PLZ = ortParts[0];
              }
              newRow.Ort = ortParts.slice(1).join(" ");
            } else {
              newRow.Ort = ortValue;
            }
          }
        }
        
        // Telefon - WICHTIG: Spalte 34 (Excel) = Index 33 (Array), Spalte 35 (Excel) = Index 34 (Array)
        // Excel-Spalten sind 1-basiert, Arrays sind 0-basiert!
        // TEST BESTÄTIGT: Spalte 34 hat "Telefon", Spalte 35 hat "Mobiltelefon"
        let telefonValue = "";
        
        // WICHTIG: Spalte 34 in Excel = Index 33 im Array!
        // Prüfe zuerst direkt Index 33 (Spalte 34 = "Telefon")
        // WICHTIG: Excel kann Zahlen als Number-Objekte zurückgeben (z.B. 1797856319), konvertiere zu String
        if (row.length > 33 && row[33] !== undefined && row[33] !== null) {
          const rawValue = row[33];
          // Konvertiere zu String, auch wenn es eine Zahl ist (z.B. 1797856319 → "1797856319")
          // WICHTIG: Bei Zahlen mit führender Null (z.B. 01797856319) wird die Null verloren gehen
          // Aber XLSX sollte Zahlen als String zurückgeben wenn raw: false verwendet wird
          let strValue;
          if (typeof rawValue === 'number') {
            // Wenn es eine Zahl ist, konvertiere zu String und füge führende Null hinzu wenn nötig
            strValue = String(rawValue);
            // Prüfe ob es wie eine deutsche Mobilnummer aussieht (11 Ziffern, beginnt mit 0)
            // Wenn die Zahl 11 Ziffern hat, füge führende 0 hinzu
            if (strValue.length === 10 && strValue.startsWith('1')) {
              strValue = '0' + strValue;
            }
          } else {
            strValue = String(rawValue).trim();
          }
          if (strValue && strValue !== "None" && strValue !== "null" && strValue !== "") {
            telefonValue = strValue;
          }
        }
        
        // Falls leer oder "None", versuche Mobiltelefon (Spalte 35 = Index 34)
        if ((!telefonValue || telefonValue === "None" || telefonValue === "null" || telefonValue === "") && row.length > 34 && row[34] !== undefined && row[34] !== null) {
          const rawValue = row[34];
          // Konvertiere zu String, auch wenn es eine Zahl ist
          let strValue;
          if (typeof rawValue === 'number') {
            strValue = String(rawValue);
            if (strValue.length === 10 && strValue.startsWith('1')) {
              strValue = '0' + strValue;
            }
          } else {
            strValue = String(rawValue).trim();
          }
          if (strValue && strValue !== "None" && strValue !== "null" && strValue !== "") {
            telefonValue = strValue;
          }
        }
        
        // Falls immer noch leer, versuche Header-basierte Suche
        if ((!telefonValue || telefonValue === "None" || telefonValue === "null" || telefonValue === "") && colIndices.telefon >= 0 && row.length > colIndices.telefon) {
          const headerValue = String(row[colIndices.telefon] || "").trim();
          if (headerValue && headerValue !== "None" && headerValue !== "null" && headerValue !== "") {
            telefonValue = headerValue;
          }
        }
        
        // Zusätzlicher Fallback: Suche in allen Spalten nach Telefonnummer-ähnlichen Werten
        // (für den Fall, dass die Spalten-Indizes falsch sind)
        if ((!telefonValue || telefonValue === "None" || telefonValue === "null" || telefonValue === "") && row.length > 30) {
          // Prüfe Spalten 30-40 (umfasst Telefon und Mobiltelefon)
          for (let i = 30; i < Math.min(40, row.length); i++) {
            const testValue = String(row[i] || "").trim();
            // Prüfe ob es wie eine Telefonnummer aussieht (enthält Ziffern und ist nicht zu kurz/lang)
            if (testValue && testValue !== "None" && testValue !== "null" && /\d/.test(testValue)) {
              const cleaned = testValue.replace(/[\s\-\(\)]/g, '');
              // Wenn es mindestens 5 Ziffern hat und nicht wie eine PLZ aussieht
              if (cleaned.length >= 5 && cleaned.length <= 20 && !/^\d{5}$/.test(cleaned)) {
                // Prüfe ob es nicht offensichtlich falsch ist
                if (!testValue.toLowerCase().includes("cube") && 
                    !testValue.toLowerCase().includes("haibike") &&
                    !testValue.toLowerCase().includes("hersteller") &&
                    !testValue.toLowerCase().includes("fahrrad")) {
                  telefonValue = testValue;
                  break;
                }
              }
            }
          }
        }
        
        // Setze Telefon wenn vorhanden und es eine Telefonnummer ist (enthält Zahlen)
        // WICHTIG: Mindestlänge auf 5 reduziert für kurze Telefonnummern (z.B. "0171" oder internationale Nummern)
        // Entferne Leerzeichen, Bindestriche und andere Formatierungszeichen für bessere Validierung
        if (telefonValue && telefonValue !== "None" && telefonValue !== "null") {
          // Bereinige Telefonnummer: Entferne Leerzeichen, Bindestriche, Klammern
          const cleanedTelefon = telefonValue.replace(/[\s\-\(\)]/g, '');
          
          // Prüfe ob es eine gültige Telefonnummer ist (enthält Ziffern und mindestens 5 Zeichen)
          if (/\d/.test(cleanedTelefon) && cleanedTelefon.length >= 5) {
            // Filtere nur offensichtlich falsche Werte (Markennamen, PLZ, etc.)
            const isInvalid = cleanedTelefon.toLowerCase().includes("cube") || 
                cleanedTelefon.toLowerCase().includes("haibike") ||
                cleanedTelefon.toLowerCase().includes("hersteller") ||
                cleanedTelefon.toLowerCase().includes("fahrrad") ||
                /^\d{5}$/.test(cleanedTelefon); // Keine PLZ (genau 5 Ziffern ohne Formatierung)
            
            if (!isInvalid) {
              // Verwende die bereinigte Version, aber behalte Original-Formatierung wenn möglich
              newRow.Telefon = telefonValue.trim();
            }
          }
        }
        
        if (colIndices.email >= 0) newRow.Email = String(row[colIndices.email] || "").trim();
        
        // Leasingrate
        if (colIndices.leasingrate >= 0) {
          const rateValue = row[colIndices.leasingrate];
          if (rateValue !== undefined && rateValue !== null && rateValue !== "") {
            newRow.Leasingrate = parseFloat(rateValue) || 0;
          }
        }
        
        // WICHTIG: Leere Rahmennummern müssen als null gesetzt werden, nicht als ""
        if (colIndices.rahmennummer >= 0) {
          const rahmennrValue = String(row[colIndices.rahmennummer] || "").trim();
          newRow.Rahmennummer = (rahmennrValue && rahmennrValue !== "" && rahmennrValue !== "#") ? rahmennrValue : null;
        } else {
          // Falls keine Spalte gefunden, verwende die bereits geparste Variable
          newRow.Rahmennummer = (rahmennummer && rahmennummer.trim() !== "" && rahmennummer !== "#") ? rahmennummer.trim() : null;
        }
        if (colIndices.unternehmen >= 0) newRow.Unternehmen = String(row[colIndices.unternehmen] || "").trim();
        
        // Marke - prüfe ob es wirklich eine Marke ist
        if (colIndices.marke >= 0) {
          const markeValue = String(row[colIndices.marke] || "").trim();
          if (markeValue && markeValue.toLowerCase() !== "ebike" && !/\d{5}/.test(markeValue)) {
            newRow.Marke = markeValue;
          }
        }
        
        if (colIndices.kundennummer >= 0) newRow.Kundennummer = String(row[colIndices.kundennummer] || "").trim();
        
        // Parse Daten - normalisiere zu ISO-Format
        if (colIndices.start >= 0) {
          const startDateRaw = formatExcelDate(row[colIndices.start]);
          // Normalisiere Datum zu ISO-Format
          const normalizeDate = (dateStr) => {
            if (!dateStr) return "";
            const str = String(dateStr).trim();
            
            // Bereits ISO-Format?
            if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
              return str;
            }
            
            // DE-Format? "1.5.2025" → "2025-05-01"
            const deMatch = str.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
            if (deMatch) {
              const day = deMatch[1].padStart(2, '0');
              const month = deMatch[2].padStart(2, '0');
              const year = deMatch[3];
              return `${year}-${month}-${day}`;
            }
            
            return str;
          };
          newRow.Start = normalizeDate(startDateRaw);
        }
        
        if (colIndices.ende >= 0) {
          const endDateRaw = formatExcelDate(row[colIndices.ende]);
          const normalizeDate = (dateStr) => {
            if (!dateStr) return "";
            const str = String(dateStr).trim();
            if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
            const deMatch = str.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
            if (deMatch) {
              const day = deMatch[1].padStart(2, '0');
              const month = deMatch[2].padStart(2, '0');
              const year = deMatch[3];
              return `${year}-${month}-${day}`;
            }
            return str;
          };
          newRow.Ende = normalizeDate(endDateRaw);
        } else if (newRow.Start) {
          // Berechne Enddatum: Start + 3 Jahre (falls nicht vorhanden)
          const start = new Date(newRow.Start + "T00:00:00");
          if (!isNaN(start.getTime())) {
            const end = new Date(start);
            end.setFullYear(end.getFullYear() + 3);
            newRow.Ende = end.toISOString().split('T')[0];
          }
        }
        if (colIndices.inspektion >= 0) {
          newRow.LetzteInspektion = formatExcelDate(row[colIndices.inspektion]);
        }
        
        // ServiceBudget - bei Eurorad gibt es keine ServiceBudget-Spalte, daher leer lassen
        // Falls später eine Spalte hinzugefügt wird, wird sie hier verarbeitet
        if (colIndices.serviceBudget >= 0) {
          const rawValue = row[colIndices.serviceBudget];
          if (rawValue !== undefined && rawValue !== null && rawValue !== "") {
            newRow.ServiceBudget = typeof rawValue === "number" ? rawValue : String(rawValue).trim();
          }
        }
        
        // Normalisiere ServiceBudget (falls vorhanden)
        if (newRow.ServiceBudget) {
          const normalizedBudget = normalizeServiceBudget(newRow.ServiceBudget);
          newRow.ServiceBudget = normalizedBudget.display;
        } else {
          newRow.ServiceBudget = ""; // Leer bei Eurorad (kein Service-Paket)
        }
        
        // Setze Anbieter
        newRow.Anbieter = "Eurorad";
        
        // Setze Status - bei Eurorad ist "Status der Überlassungsvereinbarung" wichtig
        if (colIndices.status >= 0) {
          const statusValue = String(row[colIndices.status] || "").trim().toLowerCase();
          // Prüfe auch "Status" Spalte (Spalte 26) falls vorhanden
          const statusCol26 = headerRow.findIndex(h => String(h || "").toLowerCase().includes("status") && !String(h || "").toLowerCase().includes("überlassung"));
          let statusValue2 = "";
          if (statusCol26 >= 0 && row[statusCol26]) {
            statusValue2 = String(row[statusCol26] || "").trim().toLowerCase();
          }
          
          // Verwende Status-Spalte (26) wenn vorhanden, sonst Status der Überlassungsvereinbarung
          const finalStatus = statusValue2 || statusValue;
          
          if (finalStatus === "aktiv" || finalStatus === "submitted") {
            newRow.Status = "Nicht kontaktiert";
          } else if (finalStatus.includes("abgebrochen") || finalStatus.includes("cancelled")) {
            newRow.Status = "Abgebrochen";
          } else if (finalStatus === "not submitted") {
            newRow.Status = "Nicht kontaktiert"; // Noch nicht eingereicht = nicht kontaktiert
          } else {
            newRow.Status = finalStatus || "Nicht kontaktiert";
          }
        } else {
          newRow.Status = "Nicht kontaktiert";
        }
        
        newRow.Historie = [];
        
        // WICHTIG: Stelle sicher, dass Anbieter immer "Eurorad" ist
        newRow.Anbieter = "Eurorad";
        
        parsedData.push(newRow);
      }
      
      console.log(`📊 Geparste Daten: ${parsedData.length} Verträge`);
      console.log(`   → Verarbeitet: ${processedRows} Zeilen`);
      console.log(`   → Übersprungen: ${skippedRows} Zeilen`);
      
      // Prüfe ob genug Daten geparst wurden
      if (parsedData.length < 50) {
        console.error(`❌ WARNUNG: Nur ${parsedData.length} Verträge geparst (erwartet: ~146)!`);
        console.error(`   → Mögliche Probleme:`);
        console.error(`      1. Datei hat weniger Zeilen als erwartet`);
        console.error(`      2. Viele Zeilen wurden übersprungen`);
        console.error(`      3. Spalten-Mapping ist falsch`);
      }
        
        // Debug: Zeige erste 5 geparste Zeilen
        if (parsedData.length > 0) {
          console.log("🔍 Erste 5 geparste Verträge:");
          parsedData.slice(0, 5).forEach((row, idx) => {
            console.log(`  ${idx + 1}. OrderID: "${row.OrderID}", Kunde: "${row.Kunde}", Produkt: "${row.Produkt}", Marke: "${row.Marke}", Anbieter: "${row.Anbieter}"`);
          });
        }
        
        if (parsedData.length > 0) {
          const withOrderID = parsedData.filter(d => d.OrderID && d.OrderID.trim() !== "");
          
          console.log(`📊 Verträge mit OrderID: ${withOrderID.length} von ${parsedData.length}`);
          
          if (withOrderID.length === 0) {
            console.error("❌❌❌ KRITISCH: KEINE Datensätze mit OrderID gefunden!");
            alert("❌ Fehler: Keine Datensätze mit OrderID gefunden! Bitte prüfen Sie die Datei.");
            return;
          }
          
          // Prüfe auf doppelte OrderIDs
          const orderIdMap = new Map();
          const duplicates = [];
          withOrderID.forEach((d, idx) => {
            if (orderIdMap.has(d.OrderID)) {
              duplicates.push({ orderID: d.OrderID, index: idx, kunde: d.Kunde });
            } else {
              orderIdMap.set(d.OrderID, d);
            }
          });
          
          if (duplicates.length > 0) {
            console.warn(`⚠️ ${duplicates.length} doppelte OrderIDs gefunden:`, duplicates.slice(0, 10));
            // Bei Duplikaten: Verwende Rahmennummer oder Zeilenindex für Eindeutigkeit
            duplicates.forEach((dup, idx) => {
              const contract = withOrderID[dup.index];
              if (contract.Rahmennummer && contract.Rahmennummer !== "") {
                const cleanRahmen = contract.Rahmennummer.replace(/^#+/, "");
                withOrderID[dup.index].OrderID = `${contract.OrderID}-${cleanRahmen}`;
              } else {
                // Verwende Zeilenindex im Array
                withOrderID[dup.index].OrderID = `${contract.OrderID}-IDX${dup.index}`;
              }
            });
            console.log(`   → ${duplicates.length} OrderIDs wurden eindeutig gemacht`);
          }
          
          console.log(`📤 Starte Import von ${withOrderID.length} Eurorad-Verträgen...`);
          console.log(`   → Erste 5 Verträge:`, withOrderID.slice(0, 5).map(d => ({
            OrderID: d.OrderID,
            Kunde: d.Kunde,
            Produkt: d.Produkt,
            Marke: d.Marke,
            Anbieter: d.Anbieter
          })));
          
          // DIREKTER IMPORT: Schreibe jeden Vertrag EINZELN direkt ins Backend
          // Das umgeht alle Matching-Probleme und garantiert, dass alle Daten importiert werden
          console.log(`\n🚀 STARTE DIREKTEN IMPORT INS BACKEND...`);
          
          let successCount = 0;
          let errorCount = 0;
          let updatedCount = 0;
          
          // Importiere contractToDataset Funktion - verwende die aus useData
          // Aber für Debug: Zeige was gesetzt wird
          const contractToDatasetLocal = (contract) => {
            const normalizedBudget = normalizeServiceBudget(contract.ServiceBudget || "");
            const kunde = contract.Kunde || (contract.Vorname && contract.Nachname ? `${contract.Vorname} ${contract.Nachname}`.trim() : "");
            
            const dataset = {
              order_id: contract.OrderID,
              kundennummer: contract.Kundennummer || "",
              kunde: kunde,
              unternehmen: contract.Unternehmen || "",
              // WICHTIG: Telefon explizit setzen, auch wenn leer (für Updates)
              // Stelle sicher, dass Telefonnummer nicht verloren geht
              telefon: contract.Telefon && typeof contract.Telefon === 'string' && contract.Telefon.trim() !== "" ? contract.Telefon.trim() : (contract.Telefon === null ? null : (contract.Telefon || null)),
              email: contract.Email || "",
              ort: contract.Ort || "",
              plz: contract.PLZ || "",
              start: contract.Start || "",
              ende: contract.Ende || "",
              leasingrate: contract.Leasingrate || 0,
              anbieter: contract.Anbieter || "Eurorad",
              produkt: contract.Produkt || "",
              marke: contract.Marke || "",
              fahrradtyp: contract.Fahrradtyp || "",
              rahmennummer: (contract.Rahmennummer && typeof contract.Rahmennummer === 'string' && contract.Rahmennummer.trim() !== "" && contract.Rahmennummer.trim() !== "#") ? contract.Rahmennummer.trim() : null,
              service_budget: normalizedBudget.type === "none" ? null : (normalizedBudget.display || null),
              service_status: contract.ServiceStatus || "Nicht kontaktiert",
              status: contract.Status || "Nicht kontaktiert",
              historie: contract.Historie || [],
            };
            
            // Debug für erste 5 Verträge und für "Christoph Schröteler"
            if (successCount + updatedCount < 5 || (contract.Kunde && contract.Kunde.includes("Schröteler"))) {
              console.log(`🔍 Dataset für ${contract.OrderID} (${contract.Kunde}):`, {
                telefon: dataset.telefon || "LEER",
                produkt: dataset.produkt || "LEER",
                marke: dataset.marke || "LEER",
                kunde: dataset.kunde || "LEER",
                order_id: dataset.order_id || "LEER"
              });
            }
            
            return dataset;
          };
          
          for (let i = 0; i < withOrderID.length; i++) {
            const contract = withOrderID[i];
            try {
              const dataset = contractToDatasetLocal(contract);
              
              // Versuche zu erstellen
              try {
                await api.createDataset(dataset);
                successCount++;
                // Reduziere Logging - nur erste 5 und dann alle 50
                if (i < 5 || (i + 1) % 50 === 0) {
                  console.log(`   ✓ [${i + 1}/${withOrderID.length}] ${contract.OrderID} - ${contract.Kunde || 'Kein Name'}`);
                }
              } catch (createErr) {
                // #region agent log
                fetch('http://127.0.0.1:7242/ingest/ab8e3b3b-a8e0-4d3c-8fe8-55a18a44fda2',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'App.jsx:createErr_caught',message:'Fehler beim Erstellen gefangen',data:{order_id:contract.OrderID,error_status:createErr.status,error_message:createErr.message,error_data:createErr.data,is_409:createErr.status===409},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H3'})}).catch(()=>{});
                // #endregion
                
                // Wenn bereits vorhanden (409), versuche Update mit Lock
                if (createErr.status === 409 || createErr.message?.includes('existiert bereits') || createErr.message?.includes('UNIQUE constraint')) {
                  try {
                    // Versuche die Dataset-ID aus der Fehlermeldung zu extrahieren
                    let existingId = null;
                    const errorDetail = createErr.data?.detail || createErr.message || "";
                    // Versuche verschiedene Formate: "ID: 123", "ID:123", "ID=123"
                    const idMatch = errorDetail.match(/ID[:\s=]+(\d+)/i);
                    if (idMatch) {
                      existingId = parseInt(idMatch[1]);
                    }
                    
                    // #region agent log
                    fetch('http://127.0.0.1:7242/ingest/ab8e3b3b-a8e0-4d3c-8fe8-55a18a44fda2',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'App.jsx:409_error_handling',message:'409 Fehler behandelt',data:{order_id:contract.OrderID,error_detail:errorDetail,extracted_id:existingId,has_id_match:!!idMatch},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H2'})}).catch(()=>{});
                    // #endregion
                    
                    let existing = null;
                    if (existingId) {
                      // Wenn ID gefunden, verwende diese direkt
                      const existingDatasets = await api.getDatasets();
                      existing = existingDatasets.find(d => d.id === existingId);
                      
                      // #region agent log
                      fetch('http://127.0.0.1:7242/ingest/ab8e3b3b-a8e0-4d3c-8fe8-55a18a44fda2',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'App.jsx:409_error_handling:id_found',message:'Dataset mit ID gefunden',data:{order_id:contract.OrderID,existing_id:existingId,found:!!existing,existing_order_id:existing?.order_id},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H2'})}).catch(()=>{});
                      // #endregion
                    }
                    
                    // Falls nicht gefunden, suche nach order_id oder rahmennummer
                    if (!existing) {
                      const existingDatasets = await api.getDatasets();
                      // Verbesserte Suche: Prüfe zuerst order_id, dann rahmennummer
                      existing = existingDatasets.find(d => {
                        // Prüfe order_id zuerst (normalisiert)
                        if (contract.OrderID && d.order_id) {
                          const normalizedOrderId = String(contract.OrderID).trim().toLowerCase();
                          const dOrderId = String(d.order_id).trim().toLowerCase();
                          if (normalizedOrderId === dOrderId) {
                            return true;
                          }
                        }
                        // Dann prüfe rahmennummer (wenn beide vorhanden)
                        if (contract.Rahmennummer && d.rahmennummer) {
                          const normalizedRahmennummer = String(contract.Rahmennummer).trim().toLowerCase();
                          const dRahmennummer = String(d.rahmennummer).trim().toLowerCase();
                          if (normalizedRahmennummer === dRahmennummer && normalizedRahmennummer !== '') {
                            return true;
                          }
                        }
                        return false;
                      });
                      
                      // #region agent log
                      fetch('http://127.0.0.1:7242/ingest/ab8e3b3b-a8e0-4d3c-8fe8-55a18a44fda2',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'App.jsx:409_error_handling:search_fallback',message:'Suche nach order_id/rahmennummer',data:{order_id:contract.OrderID,rahmennummer:contract.Rahmennummer,found:!!existing,existing_id:existing?.id,existing_order_id:existing?.order_id},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H2'})}).catch(()=>{});
                      // #endregion
                    }
                    
                    if (existing) {
                      // Lock Dataset vor Update
                      try {
                        await api.lockDataset(existing.id);
                        await api.updateDataset(existing.id, dataset);
                        await api.unlockDataset(existing.id);
                        updatedCount++;
                        // Reduziere Logging - nur erste 5 und dann alle 50
                        if (i < 5 || (i + 1) % 50 === 0) {
                          console.log(`   ↻ [${i + 1}/${withOrderID.length}] ${contract.OrderID} - ${contract.Kunde || 'Kein Name'} (aktualisiert)`);
                        }
                      } catch (lockErr) {
                        // Falls Lock fehlschlägt, versuche Update ohne Lock
                        if (lockErr.status === 403) {
                          // Dataset ist bereits gelockt - überspringe
                          skippedCount++;
                          if (i < 10) {
                            console.warn(`   ⏭️ [${i + 1}/${withOrderID.length}] ${contract.OrderID} - bereits gelockt, überspringe`);
                          }
                        } else {
                          // Anderer Fehler - versuche Update trotzdem
                          await api.updateDataset(existing.id, dataset);
                          updatedCount++;
                        }
                      }
                    } else {
                      errorCount++;
                      if (i < 10) {
                        console.warn(`   ⏭️ [${i + 1}/${withOrderID.length}] ${contract.OrderID} - nicht gefunden zum Update`);
                      }
                    }
                  } catch (updateErr) {
                    errorCount++;
                    // Reduziere Logging - nur erste 3 und dann alle 50
                    if (i < 3 || (i + 1) % 50 === 0) {
                      console.error(`   ✗ [${i + 1}/${withOrderID.length}] ${contract.OrderID} - Update fehlgeschlagen`);
                    }
                  }
                } else {
                  errorCount++;
                  // Reduziere Logging - nur erste 3 und dann alle 50
                  if (i < 3 || (i + 1) % 50 === 0) {
                    console.error(`   ✗ [${i + 1}/${withOrderID.length}] ${contract.OrderID} - Fehler`);
                  }
                }
              }
              
              // Verzögerung um Backend nicht zu überlasten
              if ((i + 1) % 10 === 0 && i > 0) {
                await new Promise(resolve => setTimeout(resolve, 200));
              }
            } catch (err) {
              errorCount++;
              // Reduziere Logging - nur erste 3 und dann alle 50
              if (i < 3 || (i + 1) % 50 === 0) {
                console.error(`   ✗ [${i + 1}/${withOrderID.length}] ${contract.OrderID} - Fehler`);
              }
            }
          }
          
          console.log(`\n✅✅✅ EURORAD-IMPORT ABGESCHLOSSEN!`);
          console.log(`   ✅ Neu erstellt: ${successCount}`);
          console.log(`   ↻ Aktualisiert: ${updatedCount}`);
          console.log(`   ❌ Fehler: ${errorCount}`);
          console.log(`   📊 Gesamt verarbeitet: ${successCount + updatedCount} von ${withOrderID.length}`);
          
          // WICHTIG: localStorage wird NICHT verwendet
          
          // WICHTIG: Lade Daten neu vom Backend
          console.log(`\n🔄 Lade Daten neu vom Backend...`);
          try {
            await loadContracts(true); // true = skipMerge, überschreibe komplett
            console.log(`✅ Daten erfolgreich neu geladen`);
            
            // Prüfe ob Eurorad-Daten jetzt vorhanden sind
            const allContracts = await api.getDatasets();
            const euroradInBackend = allContracts.filter(d => 
              d.anbieter && (
                d.anbieter.toLowerCase().includes("eurorad") ||
                d.anbieter === "Eurorad"
              )
            ).length;
            
            console.log(`📊 Eurorad-Datensätze im Backend nach Import: ${euroradInBackend}`);
            
            if (euroradInBackend < 50) {
              console.warn(`⚠️ WARNUNG: Nur ${euroradInBackend} Eurorad-Datensätze im Backend (erwartet: ~${withOrderID.length})`);
              alert(`⚠️ Import abgeschlossen, aber nur ${euroradInBackend} von ${withOrderID.length} Datensätzen gefunden.\n\nBitte prüfen Sie die Browser-Konsole für Details.`);
            } else {
              alert(`✅ Import erfolgreich!\n\n${successCount + updatedCount} von ${withOrderID.length} Verträgen verarbeitet.\n\n${euroradInBackend} Eurorad-Datensätze im Backend.`);
            }
          } catch (reloadErr) {
            console.error(`❌ Fehler beim Neuladen der Daten:`, reloadErr);
            alert(`⚠️ Import abgeschlossen, aber Fehler beim Neuladen der Daten.\n\nBitte laden Sie die Seite manuell neu (F5).`);
          }
      }
    } catch (error) {
      console.error('❌ Fehler beim Auto-Import von Eurorad.xlsx:', error);
    }
  };

  // Auto-Import von BusinessBike_zusammengefuehrt.xlsx
  const autoImportBusinessBike = async (forceImport = false) => {
    try {
      const filePath = '/BusinessBike_zusammengefuehrt.xlsx';
      
      console.log(`🔍🔍🔍 STARTE BUSINESSBIKE-IMPORT...`);
      const response = await fetch(filePath);
      
      if (!response.ok) {
        console.log(`ℹ️ BusinessBike_zusammengefuehrt.xlsx nicht gefunden (Status: ${response.status}) - überspringe Auto-Import`);
        return;
      }
      
      console.log(`✅ Datei gefunden, starte Parsing...`);

      // Prüfe ob bereits BusinessBike Daten vorhanden sind (nur wenn nicht forciert)
      let shouldImport = true;
      if (!forceImport) {
        try {
          const existingDatasets = await api.getDatasets();
          const bbCount = existingDatasets.filter(d => 
            d.anbieter && (
              d.anbieter.toLowerCase().includes("businessbike") ||
              d.anbieter === "Businessbike"
            )
          ).length;
          
          console.log(`🔍 BusinessBike-Datensätze im Backend: ${bbCount}`);
          
          // Wenn bereits genug Daten vorhanden sind, überspringe Import
          // Erwartet werden ~176 aktive BusinessBike-Verträge
          if (bbCount >= 150) {
            console.log(`✅ Backend enthält bereits ${bbCount} BusinessBike-Datensätze – Import nicht nötig`);
            shouldImport = false;
          } else {
            console.log(`⚠️ Nur ${bbCount} BusinessBike-Datensätze gefunden (erwartet: ~176) – Import wird durchgeführt`);
          }
        } catch (backendCheckError) {
          console.warn("⚠️ Konnte Backend nicht prüfen, führe Import durch:", backendCheckError);
          shouldImport = true;
        }
      }
      
      if (!shouldImport) {
        console.log('⏭️ Import wird übersprungen - genug Daten bereits vorhanden');
        return;
      }

      // Lade Excel-Datei
      const arrayBuffer = await response.arrayBuffer();
      const XLSX = await import('xlsx');
      const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: 'array' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: "" });
      
      console.log(`📋 Header:`, data[0]);
      console.log(`📊 Anzahl Zeilen: ${data.length}`);
      
      // Verwende parseBusinessBike aus ImportModal
      const parsedData = await parseBusinessBike(data);
      
      console.log(`📊 Geparste Datensätze: ${parsedData.length}`);
      
      if (parsedData.length === 0) {
        console.error("❌ Keine Daten aus Excel geparst!");
        return;
      }
      
      if (parsedData.length > 0) {
        // Prüfe ob alle Datensätze eine OrderID haben
        const withOrderID = parsedData.filter(d => d.OrderID && d.OrderID.trim() !== '');
        console.log(`📊 Datensätze mit OrderID: ${withOrderID.length} von ${parsedData.length}`);
        
        if (withOrderID.length === 0) {
          console.error("❌❌❌ KRITISCH: KEINE Datensätze mit OrderID gefunden!");
          console.error("   Verfügbare Header:", data[0]);
          if (data.length > 1) {
            console.error("   Erste Datenzeile:", data[1]);
          }
          throw new Error("Keine gültigen Datensätze mit OrderID gefunden!");
        }
        
        console.log(`📤📤📤 STARTE IMPORT VON ${withOrderID.length} BUSINESSBIKE-VERTRÄGEN...`);
        
        try {
          console.log(`   → Rufe bulkUpsert auf...`);
          await bulkUpsert(withOrderID);
          console.log(`   ✅ bulkUpsert abgeschlossen`);
          
          // Warte länger, damit Backend alle Daten verarbeitet hat
          const waitTime = withOrderID.length > 200 ? 15000 : withOrderID.length > 100 ? 12000 : 8000;
          console.log(`   → Warte ${waitTime}ms auf Backend-Verarbeitung...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          
          // Verifikation: Prüfe ob Daten wirklich im Backend sind
          console.log(`   → Prüfe Backend-Daten...`);
          const datasets = await api.getDatasets();
          const bbCount = datasets.filter(d => 
            d.anbieter && (
              d.anbieter.toLowerCase().includes("businessbike") ||
              d.anbieter === "Businessbike"
            )
          ).length;
          
          console.log(`   → Backend hat jetzt ${datasets.length} Gesamt-Datensätze`);
          console.log(`   → Davon BusinessBike: ${bbCount}`);
          
          if (bbCount > 0) {
            console.log(`✅✅✅ BUSINESSBIKE-IMPORT ERFOLGREICH!`);
            console.log(`   ✅ ${withOrderID.length} Verträge verarbeitet`);
            console.log(`   ✅ ${bbCount} BusinessBike-Verträge jetzt im Backend`);
            
            // Lade Daten neu - verwende loadContracts falls verfügbar
            console.log(`   → Lade Daten neu...`);
            try {
              if (typeof loadContracts === 'function') {
                await loadContracts(true); // true = skipMerge, lade komplett neu
              } else {
                // Fallback: Seite neu laden
                setTimeout(() => window.location.reload(), 2000);
              }
              console.log(`   ✅ Daten neu geladen`);
            } catch (reloadErr) {
              console.warn("⚠️ Fehler beim Neuladen, lade Seite neu:", reloadErr);
              setTimeout(() => window.location.reload(), 2000);
            }
          } else {
            console.warn(`⚠️ Import abgeschlossen, aber keine BusinessBike-Daten im Backend gefunden!`);
          }
          
          // WICHTIG: localStorage wird NICHT verwendet
        } catch (importError) {
          console.error("❌ Fehler beim Import:", importError);
          throw importError;
        }
      }
    } catch (error) {
      console.error('❌ Fehler beim Auto-Import von BusinessBike_zusammengefuehrt.xlsx:', error);
    }
  };

  // Auto-Logout-Logik
  useEffect(() => {
    let timeout;
    let warningTimeout;

    const resetTimer = () => {
      clearTimeout(timeout);
      clearTimeout(warningTimeout);
      setShowInactivityWarning(false);
      
      if (isLoggedIn) {
        // Warnung 10 Sekunden vor Logout anzeigen
        warningTimeout = setTimeout(() => {
          setShowInactivityWarning(true);
        }, INACTIVITY_TIMEOUT - WARNING_TIME);
        
        // Logout nach vollständiger Inaktivität
        timeout = setTimeout(() => {
          setShowInactivityWarning(false);
          handleLogout();
        }, INACTIVITY_TIMEOUT);
      }
    };

    const handleActivity = () => {
      resetTimer();
    };

    if (isLoggedIn) {
      // Initialer Timer-Start
      resetTimer();

      // Event-Listener für Benutzeraktivität
      window.addEventListener("mousemove", handleActivity);
      window.addEventListener("keypress", handleActivity);
      window.addEventListener("keydown", handleActivity);
      window.addEventListener("click", handleActivity);
      window.addEventListener("scroll", handleActivity);
      window.addEventListener("touchstart", handleActivity);
    }

    // Cleanup-Funktion
    return () => {
      clearTimeout(timeout);
      clearTimeout(warningTimeout);
      window.removeEventListener("mousemove", handleActivity);
      window.removeEventListener("keypress", handleActivity);
      window.removeEventListener("keydown", handleActivity);
      window.removeEventListener("click", handleActivity);
      window.removeEventListener("scroll", handleActivity);
      window.removeEventListener("touchstart", handleActivity);
    };
  }, [isLoggedIn]); // Abhängigkeit von isLoggedIn

  const handleLoginSuccess = (employeeId, userName, isAdminFromBackend) => {
    setCurrentUser(userName || employeeId); // Zeige Name an, falls vorhanden
    localStorage.setItem("current_user", userName || employeeId);
    localStorage.setItem("current_user_id", employeeId); // Speichere auch die ID für interne Zwecke
    
    // Prüfe ob Admin (admin123 oder admin)
    const adminCheck = isAdminFromBackend || employeeId.toLowerCase() === "admin" || employeeId.toLowerCase() === "admin123";
    setIsAdmin(adminCheck);
    localStorage.setItem("is_admin", adminCheck.toString());
    
    setIsLoggedIn(true);
    
    // Verträge neu laden, nachdem sich der Benutzer eingeloggt hat
    if (loadContracts) {
      loadContracts();
    }
  };

  const handleLogout = () => {
    api.clearToken();
    localStorage.removeItem("current_user");
    localStorage.removeItem("is_admin");
    setIsLoggedIn(false);
    setCurrentUser("");
    setIsAdmin(false);
  };

  const [drawerMode, setDrawerMode] = useState("leasing");
  const openDrawer = (contract, mode = "leasing") => {
    setDrawerContract(contract);
    setDrawerMode(mode);
  };
  const closeDrawer = () => {
    setDrawerContract(null);
    setDrawerMode("leasing");
  };

  // WICHTIG: Aktualisiere drawerContract, wenn sich der entsprechende Contract in contracts ändert
  // Dies stellt sicher, dass der Drawer immer die neuesten Daten anzeigt (z.B. nach Status-Update)
  useEffect(() => {
    if (drawerContract?.OrderID) {
      const updatedContract = contracts.find(c => c.OrderID === drawerContract.OrderID);
      if (updatedContract) {
        // Prüfe, ob sich relevante Felder geändert haben (Status, ServiceStatus, Mitarbeiter, Historie, etc.)
        const hasChanged = 
          updatedContract.Status !== drawerContract.Status ||
          updatedContract.ServiceStatus !== drawerContract.ServiceStatus ||
          updatedContract.Mitarbeiter !== drawerContract.Mitarbeiter ||
          JSON.stringify(updatedContract.Historie) !== JSON.stringify(drawerContract.Historie) ||
          updatedContract.FollowUpDate !== drawerContract.FollowUpDate;
        
        if (hasChanged) {
          console.log(`🔄 Drawer-Update für ${drawerContract.OrderID}:`, {
            oldServiceStatus: drawerContract.ServiceStatus,
            newServiceStatus: updatedContract.ServiceStatus,
            oldStatus: drawerContract.Status,
            newStatus: updatedContract.Status
          });
          setDrawerContract(updatedContract);
        }
      }
    }
  }, [contracts, drawerContract?.OrderID]); // Nur aktualisieren wenn sich contracts ändert oder OrderID wechselt
  const openImportModal = () => setIsImportModalOpen(true);
  const closeImportModal = () => setIsImportModalOpen(false);

  const filteredContracts = useMemo(() => {
    const activeContracts = contracts.filter(c => {
      const endDate = new Date(c.Ende);
      const today = new Date();
      return endDate >= today;
    });

    let filtered = activeContracts;

    if (vendorFilter !== "Alle") {
      filtered = filtered.filter((c) => c.Anbieter === vendorFilter);
    }

    if (statusFilter !== "Alle") {
      filtered = filtered.filter((c) => c.Status === statusFilter);
    }

    if (employeeFilter !== "Alle") {
      // Konvertiere Namen zu ID für die Filterung (c.Mitarbeiter enthält die employee_id)
      const employeeId = employeeNameToId[employeeFilter] || employeeFilter;
      filtered = filtered.filter((c) => c.Mitarbeiter === employeeId);
    }

    if (companyFilter !== "Alle") {
      filtered = filtered.filter((c) => c.Unternehmen === companyFilter);
    }

    if (query) {
      const lowerQuery = query.toLowerCase();
      filtered = filtered.filter((c) =>
        Object.values(c).some(
          (val) =>
            val && String(val).toLowerCase().includes(lowerQuery)
        )
      );
    }

    return filtered;
  }, [contracts, vendorFilter, statusFilter, employeeFilter, companyFilter, query, employeeNameToId]);

  const urgentCount = useMemo(() => {
    // WICHTIG: Alle Benutzer sehen IMMER alle Verträge (keine Filterung nach Mitarbeiter)
    // Dies stellt sicher, dass die Anzahl mit dem Dashboard übereinstimmt
    const visibleContracts = contracts;

    const criticalCount = visibleContracts.filter((c) => {
      if (isCompletedOrNoInterest(c.Status)) return false;
      if (isContractExpired(c.Ende, 30)) return false;
      const isCritical = isCriticalContract(c.Ende);
      const isNotInProgress = !isInProgress(c.Status);
      return isCritical && isNotInProgress;
    }).length;

    return criticalCount;
  }, [contracts]);

  const deleteContract = async (orderId) => {
    if (!window.confirm(`Sind Sie sicher, dass Sie den Vertrag ${orderId} löschen möchten?`)) {
      return;
    }

    // Finde den Contract im State
    const contract = contracts.find((c) => c.OrderID === orderId);
    if (!contract) {
      console.error(`Contract mit OrderID ${orderId} nicht gefunden`);
      return;
    }

    // Lösche lokal aus dem State (sofort)
      setContracts((prevContracts) =>
        prevContracts.filter((contract) => contract.OrderID !== orderId)
      );
      setDrawerContract(null);

    // Lösche auch im Backend (wenn dataset_id vorhanden)
    if (contract._datasetId) {
      try {
        const token = api.getToken();
        if (token) {
          // Versuche zu locken, falls nicht bereits gelockt
          try {
            await api.lockDataset(contract._datasetId);
          } catch (lockErr) {
            // Wenn bereits gelockt oder anderer Fehler, versuche trotzdem zu löschen
            if (lockErr.status !== 409) {
              console.warn(`Konnte Datensatz nicht locken, versuche trotzdem zu löschen:`, lockErr);
            }
          }

          // Lösche im Backend
          await api.deleteDataset(contract._datasetId);
          console.log(`✅ Vertrag ${orderId} erfolgreich aus Backend gelöscht`);
        } else {
          console.warn(`Kein Token vorhanden - Vertrag nur lokal gelöscht`);
        }
      } catch (err) {
        console.error(`Fehler beim Löschen des Vertrags ${orderId} im Backend:`, err);
        // Zeige Fehlermeldung, aber behalte lokale Löschung
        alert(`Vertrag wurde lokal gelöscht, aber Backend-Löschung fehlgeschlagen: ${err.message || err}`);
      }
    } else {
      console.warn(`Keine dataset_id vorhanden - Vertrag nur lokal gelöscht`);
    }
  };

  const [workQueueFilter, setWorkQueueFilter] = useState(null); // 'critical' | 'service_mode' | null
  const [workQueueMode, setWorkQueueMode] = useState(null); // 'leasing' | 'service' | null

  const handleOpenWorkQueue = (mode = 'leasing', filter = null) => {
    setWorkQueueMode(mode); // Setze den Mode
    setWorkQueueFilter(filter); // Setze den Filter
    setActiveTab("workqueue");
  };

  const handleOpenContracts = (statusFilterValue = null) => {
    if (statusFilterValue) {
      setStatusFilter(statusFilterValue); // Setze den Status-Filter
    } else {
      setStatusFilter(null); // Kein Filter = alle Verträge anzeigen
    }
    setActiveTab("contracts"); // Wechsle zum Verträge-Tab
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "dashboard":
        return <DashboardTab contracts={contracts} onOpenWorkQueue={handleOpenWorkQueue} onOpenDrawer={openDrawer} settings={settings} currentUser={currentUser} isAdmin={isAdmin} onOpenContracts={handleOpenContracts} onUpdateContract={updateContract} />;
      case "workqueue":
        return <WorkQueueTab contracts={contracts} currentUser={currentUser} onOpenDrawer={openDrawer} onUpdateContract={updateContract} onSetStatusAndAssignee={setStatusAndAssignee} onSetServiceStatus={setServiceStatus} settings={settings} filter={workQueueFilter} onFilterChange={setWorkQueueFilter} initialMode={workQueueMode} onModeSet={setWorkQueueMode} isAdmin={isAdmin} />;
      case "contracts":
        return <ContractsTab contracts={contracts} onOpenDrawer={openDrawer} settings={settings} employees={employees} bulkUpdateStatusAndAssignee={bulkUpdateStatusAndAssignee} currentUser={currentUser} isAdmin={isAdmin} statusFilter={statusFilter} />;
      case "employees":
        return <EmployeesTab employees={employees} addEmployee={addEmployee} removeEmployee={removeEmployee} />;
      case "customers":
        return <CustomersTab contracts={contracts} />;
      case "reports":
        return <ReportsTab />;
      case "settings":
        return <SettingsTab 
          settings={settings} 
          updateSettings={updateSettings}
          onOpenImport={isAdmin ? openImportModal : null}
          onImportEurorad={isAdmin ? autoImportEurorad : null}
          onImportBusinessBike={isAdmin ? autoImportBusinessBike : null}
          resetInProgressStatus={isAdmin ? resetInProgressStatus : null}
          onSaveAllContracts={isAdmin ? saveAllContracts : null}
          isAdmin={isAdmin}
        />;
      default:
        return <DashboardTab contracts={contracts} onOpenWorkQueue={handleOpenWorkQueue} settings={settings} />;
    }
  };

  // Loading State
  if (loading) {
    return (
      <div className="app-container" style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
      }}>
        <div style={{ color: "white", fontSize: "20px" }}>
          Lädt...
        </div>
      </div>
    );
  }

  // Startup-Screen: Daten werden geladen
  if (isDataLoading) {
    return (
      <div className="app-container" style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
      }}>
        <div style={{
          background: "white",
          borderRadius: "12px",
          boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
          padding: "40px",
          width: "100%",
          maxWidth: "500px",
          textAlign: "center"
        }}>
          <div style={{ marginBottom: "30px" }}>
            <a href="https://wecycle.de" target="_blank" rel="noreferrer" style={{ display: "inline-block", marginBottom: "12px" }}>
              <img src="/we_cycle_logo.jpg" alt="Wecycle" style={{ height: "48px", width: "auto" }} />
            </a>
            <h1 style={{
              fontSize: "28px",
              fontWeight: "bold",
              color: "#333",
              marginBottom: "8px"
            }}>
              Bike Leasing Radar
            </h1>
          </div>

          <div style={{ marginBottom: "20px" }}>
            <div style={{
              width: "50px",
              height: "50px",
              border: "4px solid #f3f3f3",
              borderTop: "4px solid #667eea",
              borderRadius: "50%",
              animation: "spin 1s linear infinite",
              margin: "0 auto 20px"
            }}></div>
            <div style={{
              fontSize: "18px",
              fontWeight: "600",
              color: "#667eea",
              marginBottom: "8px"
            }}>
              System wird gestartet...
            </div>
            <div style={{
              fontSize: "14px",
              color: "#666",
              minHeight: "24px"
            }}>
              {dataLoadingProgress}
            </div>
          </div>
        </div>

        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // Login Screen
  if (!isLoggedIn) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  // Main App
  return (
    <div className="app-container">
      {/* Admin-Banner */}
      {isAdmin && (
        <div style={{
          background: "var(--color-danger)",
          color: "white",
          padding: "10px 20px",
          textAlign: "center",
          fontSize: "14px",
          fontWeight: "bold"
        }}>
          🔧 ADMIN-MODUS AKTIV - Vollständige Verwaltung
        </div>
      )}

      <Header 
        urgentCount={urgentCount} 
        currentUser={currentUser} 
        setCurrentUser={setCurrentUser} 
        onReload={() => window.location.reload()} 
        onOpenImport={isAdmin ? openImportModal : null} 
        settings={settings}
        onLogout={handleLogout}
        onImportEurorad={autoImportEurorad}
        onImportBusinessBike={autoImportBusinessBike}
      />
      
      <Tabs 
        activeTab={activeTab} 
        setActiveTab={setActiveTab}
        isAdmin={isAdmin}
      />
      
      {activeTab === "contracts" && (
        <Filters
          vendorFilter={vendorFilter} setVendorFilter={setVendorFilter}
          statusFilter={statusFilter} setStatusFilter={setStatusFilter}
          employeeFilter={employeeFilter} setEmployeeFilter={setEmployeeFilter}
          companyFilter={companyFilter} setCompanyFilter={setCompanyFilter}
          query={query} setQuery={setQuery}
          employees={employees}
          contracts={contracts}
        />
      )}

      <div className="content-area">
        {renderTabContent()}
      </div>

      {drawerContract && (
        <ContractDrawer
          contracts={contracts}
          contract={drawerContract}
          onClose={closeDrawer}
          onUpdateContract={updateContract}
          onDeleteContract={deleteContract}
          onSetStatusAndAssignee={setStatusAndAssignee}
          onSetServiceStatus={setServiceStatus}
          onOpenDrawer={openDrawer}
          currentUser={currentUser}
          mode={drawerMode}
        />
      )}

      {isImportModalOpen && (
        <ImportModal
          isOpen={isImportModalOpen}
          onClose={closeImportModal}
          bulkUpsert={bulkUpsert}
        />
      )}

      {/* Inaktivitäts-Warnung */}
      {showInactivityWarning && (
        <div style={{
          position: "fixed",
          top: "20px",
          left: "50%",
          transform: "translateX(-50%)",
          background: "#fef2f2",
          border: "2px solid #dc2626",
          borderRadius: "8px",
          padding: "16px 24px",
          boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
          zIndex: 9999,
          display: "flex",
          alignItems: "center",
          gap: "12px",
          animation: "slideDown 0.3s ease-out"
        }}>
          <span style={{ fontSize: "24px" }}>⚠️</span>
          <div>
            <div style={{ fontWeight: "600", color: "#991b1b", marginBottom: "4px" }}>
              Inaktivität erkannt
            </div>
            <div style={{ fontSize: "14px", color: "#7f1d1d" }}>
              Sie werden in 10 Sekunden automatisch ausgeloggt. Bewegen Sie die Maus, um angemeldet zu bleiben.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;


