// parseBusinessBike.js - Separate Datei für BusinessBike-Parsing
// (Ausgelagert um React Fast Refresh Probleme zu vermeiden)

import { normalizeServiceBudget } from './helpers';

export async function parseBusinessBike(data) {
  const rows = [];
  
  // Erste Zeile ist der Header
  const headerRow = data[0] || [];
  
  // Finde Spalten-Indizes (flexibel für beide Formate: dealer-statistics-report.xlsx und BusinessBike_zusammengefuehrt.xlsx)
  const findColumnIndex = (searchTerms) => {
    for (let i = 0; i < headerRow.length; i++) {
      const headerValue = String(headerRow[i] || "").toLowerCase().trim();
      for (const term of searchTerms) {
        if (headerValue === term.toLowerCase() || headerValue.includes(term.toLowerCase())) {
          return i;
        }
      }
    }
    return -1;
  };
  
  const colIndices = {
    vorgangsnummer: findColumnIndex(["vorgangsnummer", "order", "orderid", "auftrag"]),
    vorname: findColumnIndex(["vorname", "vname"]),
    nachname: findColumnIndex(["nachname", "name", "nname"]),
    kunde: findColumnIndex(["kunde", "kundenname"]),
    modell: findColumnIndex(["modell", "produkt", "model"]),
    marke: findColumnIndex(["marke", "brand"]),
    rahmennummer: findColumnIndex(["rahmennummer", "rahmen", "rahmen-nr"]),
    leasingbeginn: findColumnIndex(["leasinglaufzeitbeginn", "leasingbeginn", "start", "beginn", "laufzeitbeginn"]),
    leasingende: findColumnIndex(["leasinglaufzeitende", "leasingende", "ende", "enddatum", "laufzeitende", "vertragsende", "leasing ende"]),
    status: findColumnIndex(["status"]),
    bestelldatum: findColumnIndex(["bestelldatum", "bestellung"]),
    uebernahmedatum: findColumnIndex(["übernahmedatum", "uebernahmedatum", "übernahme"]),
    // WICHTIG: Telefon muss NACH Übernahmedatum gesucht werden, damit es nicht verwechselt wird
    // Suche nach exaktem Match zuerst, dann nach Teilstrings
    telefon: (() => {
      // Suche zuerst nach exaktem "Telefon" Match
      for (let i = 0; i < headerRow.length; i++) {
        const headerValue = String(headerRow[i] || "").trim();
        if (headerValue.toLowerCase() === "telefon") {
          return i;
        }
      }
      // Dann nach anderen Telefon-Varianten
      return findColumnIndex(["tel", "phone"]);
    })(),
    plz: findColumnIndex(["plz", "postleitzahl", "postleitz"]),
    ort: findColumnIndex(["ort", "stadt", "wohnort"]),
    email: findColumnIndex(["e-mail", "email", "mail"]),
    strasse: findColumnIndex(["straße", "strasse", "street", "l-str"]),
  };
  
  console.log("🔍 BusinessBike: Gefundene Spalten-Indizes:", colIndices);
  console.log("🔍 BusinessBike: Header-Zeile:", headerRow);
  
  // Debug: Zeige speziell Leasingende-Spalte
  if (colIndices.leasingende >= 0) {
    console.log(`✅ Leasingende-Spalte gefunden bei Index ${colIndices.leasingende}: "${headerRow[colIndices.leasingende]}"`);
  } else {
    console.warn("⚠️ Leasingende-Spalte NICHT gefunden!");
  }
  
  // Lade Warenwirtschaftsdatei für Ergänzung (nur wenn nicht bereits in zusammengeführter Datei)
  let warenwirtschaftData = null;
  try {
    const response = await fetch('/wecycle_umsatz_leasingbb.csv');
    if (response.ok) {
      const csvText = await response.text();
      const lines = csvText.split('\n').filter(line => line.trim());
      if (lines[0] && lines[0].startsWith('sep=')) {
        lines.shift();
      }
      
      warenwirtschaftData = {};
      const wwHeader = lines[0]?.split(';').map(h => h.replace(/"/g, '').trim()) || [];
      
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(';').map(v => v.replace(/^"|"$/g, '').trim());
        
        if (values[0] && (values[0].toLowerCase().includes('summe') || values[0] === '')) {
          continue;
        }
        
        const row = {};
        wwHeader.forEach((h, idx) => {
          row[h] = values[idx] || '';
        });
        
        const rahmennummer = (row['Rahmennummer'] || '').trim();
        // WICHTIG: CSV hat doppelte Spalten - verwende die zweite Gruppe (hat L-Tel)
        // Erste Gruppe: L-Vorname, L-Name, L-Str, L-PLZ, L-Ort, E-Mail, R-Tel.
        // Zweite Gruppe: L-Vorname, L-Name, L-Str, L-PLZ, L-Ort, L-Tel
        // Verwende die zweite Gruppe für Telefon (L-Tel) und erste Gruppe für Email
        const vorname1 = (row['L-Vorname'] || '').trim();
        const nachname1 = (row['L-Name'] || '').trim();
        
        // Finde alle L-Vorname Spalten (können mehrere sein)
        const vornameKeys = Object.keys(row).filter(k => k === 'L-Vorname');
        const nachnameKeys = Object.keys(row).filter(k => k === 'L-Name');
        const strKeys = Object.keys(row).filter(k => k === 'L-Str');
        const plzKeys = Object.keys(row).filter(k => k === 'L-PLZ');
        const ortKeys = Object.keys(row).filter(k => k === 'L-Ort');
        const telKeys = Object.keys(row).filter(k => k === 'L-Tel' || k === 'R-Tel.');
        
        // Verwende die letzte/nicht-leere Spalte (zweite Gruppe hat oft bessere Daten)
        let vorname = '';
        let nachname = '';
        let strasse = '';
        let plz = '';
        let ort = '';
        let telefon = '';
        
        // Durchsuche alle Vorkommen und nimm die nicht-leeren Werte
        for (const key of vornameKeys) {
          const val = (row[key] || '').trim();
          if (val && val !== '-' && val !== '') {
            vorname = val;
          }
        }
        for (const key of nachnameKeys) {
          const val = (row[key] || '').trim();
          if (val && val !== '-' && val !== '') {
            nachname = val;
          }
        }
        for (const key of strKeys) {
          const val = (row[key] || '').trim();
          if (val && val !== '-' && val !== '') {
            strasse = val;
          }
        }
        for (const key of plzKeys) {
          const val = (row[key] || '').trim();
          if (val && val !== '-' && val !== '') {
            plz = val;
          }
        }
        for (const key of ortKeys) {
          const val = (row[key] || '').trim();
          if (val && val !== '-' && val !== '') {
            ort = val;
          }
        }
        // Für Telefon: Priorisiere L-Tel (zweite Gruppe), dann R-Tel.
        for (const key of telKeys) {
          const val = (row[key] || '').trim();
          if (val && val !== '-' && val !== '' && val.length >= 8) {
            if (key === 'L-Tel') {
              telefon = val; // L-Tel hat Priorität
            } else if (!telefon) {
              telefon = val; // R-Tel. als Fallback
            }
          }
        }
        
        const normalize = (str) => String(str || '').toLowerCase().trim().replace(/[^\w\s]/g, '').replace(/\s+/g, ' ');
        const nameKey = normalize(`${vorname} ${nachname}`);
        
        if (nameKey && nameKey !== '-' && nameKey !== '' && (vorname || nachname)) {
          if (!warenwirtschaftData[nameKey]) {
            warenwirtschaftData[nameKey] = {
              Vorname: vorname,
              Nachname: nachname,
              Telefon: telefon,
              Straße: strasse,
              PLZ: plz,
              Ort: ort,
              Email: (row['E-Mail'] || '').trim(),
              Rahmennummer: rahmennummer,
            };
          } else {
            // Ergänze fehlende Daten wenn bereits vorhanden
            if (!warenwirtschaftData[nameKey].Telefon && telefon) {
              warenwirtschaftData[nameKey].Telefon = telefon;
            }
            if (!warenwirtschaftData[nameKey].Straße && strasse) {
              warenwirtschaftData[nameKey].Straße = strasse;
            }
            if (!warenwirtschaftData[nameKey].PLZ && plz) {
              warenwirtschaftData[nameKey].PLZ = plz;
            }
            if (!warenwirtschaftData[nameKey].Ort && ort) {
              warenwirtschaftData[nameKey].Ort = ort;
            }
          }
        }
      }
      console.log(`✅ Warenwirtschaftsdatei geladen: ${Object.keys(warenwirtschaftData).length} Einträge`);
    }
  } catch (err) {
    console.warn("⚠️ Konnte Warenwirtschaftsdatei nicht laden:", err);
  }
  
  // Format Excel-Datum
  const formatExcelDate = (value) => {
    if (!value && value !== 0) return "";
    
    if (value instanceof Date) {
      if (isNaN(value.getTime())) return "";
      const year = value.getFullYear();
      if (year >= 2000 && year <= 2100) {
        const month = String(value.getMonth() + 1).padStart(2, '0');
        const day = String(value.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      }
      return "";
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
      
      const parsedDate = new Date(trimmed);
      if (!isNaN(parsedDate.getTime())) {
        const year = parsedDate.getFullYear();
        if (year >= 2000 && year <= 2100) {
          const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
          const day = String(parsedDate.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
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
  
  // Verarbeite Datenzeilen
  for (let rowIndex = 1; rowIndex < data.length; rowIndex++) {
    const row = data[rowIndex];
    if (!row || row.length === 0) continue;
    
    const newRow = {};
    
    // Lese BusinessBike Daten aus Excel
    if (colIndices.vorgangsnummer >= 0) {
      newRow.OrderID = String(row[colIndices.vorgangsnummer] || "").trim();
    }
    
    // Name-Felder
    if (colIndices.vorname >= 0) newRow.Vorname = String(row[colIndices.vorname] || "").trim();
    if (colIndices.nachname >= 0) newRow.Nachname = String(row[colIndices.nachname] || "").trim();
    
    // Kunde-Feld (für zusammengeführte Datei)
    if (colIndices.kunde >= 0) {
      const kundeValue = row[colIndices.kunde];
      if (kundeValue !== undefined && kundeValue !== null && kundeValue !== "") {
        newRow.Kunde = String(kundeValue).trim();
      }
    }
    
    if (colIndices.modell >= 0) newRow.Produkt = String(row[colIndices.modell] || "").trim();
    if (colIndices.marke >= 0) newRow.Marke = String(row[colIndices.marke] || "").trim();
    if (colIndices.rahmennummer >= 0) newRow.Rahmennummer = String(row[colIndices.rahmennummer] || "").trim();
    if (colIndices.status >= 0) newRow.Status = String(row[colIndices.status] || "").trim();
    
    // Kontaktdaten direkt aus zusammengeführter Datei
    // WICHTIG: Prüfe dass Telefon wirklich eine Telefonnummer ist und kein Datum
    if (colIndices.telefon >= 0) {
      const telValue = row[colIndices.telefon];
      if (telValue !== undefined && telValue !== null && telValue !== "") {
        let telStr = typeof telValue === 'number' ? telValue.toString().replace(/\.0+$/, '') : String(telValue).trim();
        
        // Validierung: Prüfe ob es wirklich eine Telefonnummer ist (nicht ein Datum)
        // Telefonnummern haben normalerweise mindestens 8 Ziffern und enthalten keine Punkte/Slashes wie Daten
        const isDatePattern = /^\d{1,2}[\.\/]\d{1,2}[\.\/]\d{2,4}$/.test(telStr); // z.B. "19.02.2025"
        const isDatePattern2 = /^\d{4}-\d{2}-\d{2}$/.test(telStr); // z.B. "2025-02-19"
        const digitsOnly = telStr.replace(/\D/g, '');
        const hasEnoughDigits = digitsOnly.length >= 8; // Mindestens 8 Ziffern
        
        // Prüfe auch ob der Header wirklich "Telefon" ist (nicht "Übernahmedatum")
        const headerValue = headerRow[colIndices.telefon] || "";
        const isTelefonHeader = headerValue.toLowerCase().includes("telefon") && !headerValue.toLowerCase().includes("übernahme");
        
        if (telStr && telStr.toLowerCase() !== 'nan' && !isDatePattern && !isDatePattern2 && hasEnoughDigits && isTelefonHeader) {
          newRow.Telefon = telStr;
        } else if (isDatePattern || isDatePattern2) {
          console.warn(`⚠️ Zeile ${rowIndex + 1}: Telefon-Feld enthält ein Datum (${telStr}), überspringe`);
        } else if (!isTelefonHeader) {
          console.warn(`⚠️ Zeile ${rowIndex + 1}: Gefundene Spalte ist nicht "Telefon" sondern "${headerValue}", überspringe`);
        }
      }
    }
    
    if (colIndices.plz >= 0) {
      const plzValue = row[colIndices.plz];
      if (plzValue !== undefined && plzValue !== null && plzValue !== "") {
        let plzStr = typeof plzValue === 'number' ? plzValue.toString().replace(/\.0+$/, '') : String(plzValue).trim();
        if (plzStr && plzStr.toLowerCase() !== 'nan') {
          newRow.PLZ = plzStr;
        }
      }
    }
    
    if (colIndices.ort >= 0) {
      const ortValue = row[colIndices.ort];
      if (ortValue !== undefined && ortValue !== null && ortValue !== "") {
        const ortStr = String(ortValue).trim();
        if (ortStr && ortStr.toLowerCase() !== 'nan') {
          newRow.Ort = ortStr;
        }
      }
    }
    
    if (colIndices.email >= 0) {
      const emailValue = row[colIndices.email];
      if (emailValue !== undefined && emailValue !== null && emailValue !== "") {
        const emailStr = String(emailValue).trim();
        if (emailStr && emailStr.toLowerCase() !== 'nan') {
          newRow.Email = emailStr;
        }
      }
    }
    
    // Parse Daten - Startdatum
    if (colIndices.leasingbeginn >= 0) {
      newRow.Start = formatExcelDate(row[colIndices.leasingbeginn]);
    }
    
    // Parse Daten - Enddatum
    newRow.Ende = "";
    if (colIndices.leasingende >= 0) {
      const endeValue = formatExcelDate(row[colIndices.leasingende]);
      if (endeValue) {
        newRow.Ende = endeValue;
      }
    }
    
    // Fallback: Berechne Leasingende aus Leasingbeginn + 3 Jahre
    if (!newRow.Ende && newRow.Start) {
      try {
        const startDate = new Date(newRow.Start + "T00:00:00");
        if (!isNaN(startDate.getTime())) {
          const endDate = new Date(startDate);
          endDate.setFullYear(endDate.getFullYear() + 3);
          newRow.Ende = endDate.toISOString().split('T')[0];
        }
      } catch (e) {
        // Ignoriere Fehler
      }
    }
    
    // Setze Kunde aus Vorname + Nachname (falls nicht bereits gesetzt)
    if (!newRow.Kunde && (newRow.Vorname || newRow.Nachname)) {
      newRow.Kunde = `${newRow.Vorname || ""} ${newRow.Nachname || ""}`.trim();
    }
    
    // Ergänze fehlende Daten aus Warenwirtschaft
    // WICHTIG: Versuche mehrere Matching-Strategien
    if (warenwirtschaftData && newRow.Kunde) {
      const normalize = (str) => String(str || '').toLowerCase().trim().replace(/[^\w\s]/g, '').replace(/\s+/g, ' ');
      const nameKey = normalize(newRow.Kunde);
      
      // Versuche 1: Exakter Match mit normalisiertem Namen
      let wwData = warenwirtschaftData[nameKey];
      
      // Versuche 2: Match mit Vorname + Nachname (falls Kunde anders formatiert ist)
      if (!wwData && newRow.Vorname && newRow.Nachname) {
        const vornameNorm = normalize(newRow.Vorname);
        const nachnameNorm = normalize(newRow.Nachname);
        const nameKey2 = normalize(`${newRow.Vorname} ${newRow.Nachname}`);
        wwData = warenwirtschaftData[nameKey2] || warenwirtschaftData[normalize(`${vornameNorm} ${nachnameNorm}`)];
      }
      
      // Versuche 3: Suche in allen Keys nach Teilmatches
      if (!wwData) {
        const searchParts = nameKey.split(' ').filter(p => p.length > 2);
        for (const key in warenwirtschaftData) {
          const keyParts = key.split(' ').filter(p => p.length > 2);
          // Wenn mindestens 2 Teile übereinstimmen
          const matches = searchParts.filter(p => keyParts.some(kp => kp.includes(p) || p.includes(kp)));
          if (matches.length >= Math.min(2, searchParts.length)) {
            wwData = warenwirtschaftData[key];
            console.log(`✅ Teil-Match gefunden: "${newRow.Kunde}" → "${key}"`);
            break;
          }
        }
      }
      
      if (wwData) {
        // Ergänze ALLE fehlenden Daten aus Warenwirtschaft
        // WICHTIG: Auch wenn in Excel vorhanden, aber leer, verwende CSV-Daten
        if ((!newRow.Telefon || newRow.Telefon === '' || newRow.Telefon === '-') && wwData.Telefon) {
          newRow.Telefon = wwData.Telefon;
          console.log(`✅ Telefon aus CSV ergänzt für "${newRow.Kunde}": ${wwData.Telefon}`);
        }
        if ((!newRow.PLZ || newRow.PLZ === '' || newRow.PLZ === '-') && wwData.PLZ) {
          newRow.PLZ = wwData.PLZ;
        }
        if ((!newRow.Ort || newRow.Ort === '' || newRow.Ort === '-') && wwData.Ort) {
          newRow.Ort = wwData.Ort;
        }
        if ((!newRow.Email || newRow.Email === '' || newRow.Email === '-') && wwData.Email) {
          newRow.Email = wwData.Email;
        }
        // Straße wird nicht direkt gespeichert, aber könnte später verwendet werden
        if (!newRow.Rahmennummer && wwData.Rahmennummer) {
          newRow.Rahmennummer = wwData.Rahmennummer;
        }
        if (!newRow.Vorname && wwData.Vorname) {
          newRow.Vorname = wwData.Vorname;
        }
        if (!newRow.Nachname && wwData.Nachname) {
          newRow.Nachname = wwData.Nachname;
        }
        // Aktualisiere Kunde falls Name vollständiger wurde
        if (wwData.Vorname && wwData.Nachname) {
          const wwName = `${wwData.Vorname} ${wwData.Nachname}`.trim();
          if (wwName && wwName !== newRow.Kunde) {
            newRow.Kunde = wwName;
          }
        }
      } else {
        console.log(`⚠️ Kein Match für "${newRow.Kunde}" in Warenwirtschaft`);
      }
    }
    
    // Setze Anbieter
    newRow.Anbieter = "Businessbike";
    
    // Setze Standardwerte
    if (!newRow.Status) newRow.Status = "Nicht kontaktiert";
    newRow.Historie = newRow.Historie || [];
    
    // ServiceBudget normalisieren
    const normalizedBudget = normalizeServiceBudget(newRow.ServiceBudget);
    newRow.ServiceBudget = normalizedBudget.display;
    
    // OrderID ist erforderlich
    if (!newRow.OrderID && newRow.Rahmennummer) {
      newRow.OrderID = `BB-${newRow.Rahmennummer}`;
    }
    
    if (!newRow.OrderID) {
      continue;
    }
    
    rows.push(newRow);
  }
  
  console.log(`✅ BusinessBike: ${rows.length} Zeilen verarbeitet`);
  return rows;
}

