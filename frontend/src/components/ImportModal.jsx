// src/components/ImportModal.jsx
import React, { useState } from "react";
import * as XLSX from "xlsx";
import { normalizeServiceBudget } from "../utils/helpers";

function parseJobrad(data) {
  const rows = [];
  
  // Erste Zeile ist der Header - finde Spalten-Indizes
  const headerRow = data[0] || [];
  
  // Finde Spalten-Indizes basierend auf Header-Text (case-insensitive)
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
  
  // Mappe Header-Namen zu Spalten-Indizes (basierend auf tatsächlichen Excel-Headern)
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
  
  console.log("🔍 Gefundene Spalten-Indizes:", colIndices);
  console.log("📋 Header-Zeile (erste 10):", headerRow.slice(0, 10));
  console.log("📋 Vollständige Header-Zeile:", headerRow);
  
  // Debug: Zeige ServiceBudget-Spalte speziell
  if (colIndices.serviceBudget >= 0) {
    console.log(`✅ ServiceBudget-Spalte gefunden bei Index ${colIndices.serviceBudget}: "${headerRow[colIndices.serviceBudget]}"`);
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
      // Konvertiere zu String, falls es eine Zahl ist, und behandle leere Werte
      // WICHTIG: Behalte den ursprünglichen Wert bei (kann String oder Zahl sein)
      // normalizeServiceBudget kann mit beiden umgehen
      if (rawValue !== undefined && rawValue !== null && rawValue !== "") {
        // Wenn es eine Zahl ist, behalte sie als Zahl (für bessere Normalisierung)
        // Wenn es ein String ist, behalte ihn als String
        newRow.ServiceBudget = typeof rawValue === "number" ? rawValue : String(rawValue).trim();
      } else {
        newRow.ServiceBudget = undefined; // Wird später zu "0/3" normalisiert
      }
    }
    if (colIndices.kundennummer >= 0) newRow.Kundennummer = String(row[colIndices.kundennummer] || "").trim();
    if (colIndices.vorname >= 0) newRow.Vorname = String(row[colIndices.vorname] || "").trim();
    if (colIndices.nachname >= 0) newRow.Nachname = String(row[colIndices.nachname] || "").trim();
    if (colIndices.ort >= 0) newRow.Ort = String(row[colIndices.ort] || "").trim();
    if (colIndices.plz >= 0) newRow.PLZ = String(row[colIndices.plz] || "").trim();
    if (colIndices.telefon >= 0) newRow.Telefon = String(row[colIndices.telefon] || "").trim();
    if (colIndices.email >= 0) newRow.Email = String(row[colIndices.email] || "").trim();
    if (colIndices.leasingrate >= 0) newRow.Leasingrate = parseFloat(row[colIndices.leasingrate]) || 0;
    if (colIndices.rahmennummer >= 0) newRow.Rahmennummer = String(row[colIndices.rahmennummer] || "").trim();
    if (colIndices.unternehmen >= 0) newRow.Unternehmen = String(row[colIndices.unternehmen] || "").trim();
    if (colIndices.marke >= 0) newRow.Marke = String(row[colIndices.marke] || "").trim();
    if (colIndices.fahrradtyp >= 0) newRow.Fahrradtyp = String(row[colIndices.fahrradtyp] || "").trim();
    
    // Anbieter wird immer auf "JobRad" gesetzt (aus Dateinamen)
    newRow.Anbieter = "JobRad";

    // Clean up and format dates
    // Excel speichert Daten als Zahlen (Tage seit 1900-01-01)
    const formatExcelDate = (value) => {
      if (!value) return "";
      
      // Wenn bereits String im ISO-Format, zurückgeben
      if (typeof value === "string") {
        // Prüfe ob es ein Datum-String ist (z.B. "2023-10-28" oder "28.10.2023")
        const dateMatch = value.match(/(\d{4})-(\d{2})-(\d{2})|(\d{1,2})\.(\d{1,2})\.(\d{4})/);
        if (dateMatch) {
          if (dateMatch[1]) {
            // ISO-Format: "2023-10-28"
            return value;
          } else {
            // DE-Format: "28.10.2023" -> "2023-10-28"
            const day = dateMatch[4].padStart(2, '0');
            const month = dateMatch[5].padStart(2, '0');
            const year = dateMatch[6];
            return `${year}-${month}-${day}`;
          }
        }
        return value;
      }
      
      // Wenn Zahl: Excel-Datumscode konvertieren
      if (typeof value === "number") {
        try {
          // Excel-Datumscode: Tage seit 1900-01-01
          // XLSX hat eine Funktion dafür
          const excelEpoch = new Date(1900, 0, 1);
          const days = Math.floor(value) - 2; // Excel zählt ab 1900-01-01, aber hat einen Bug (1900 war kein Schaltjahr)
          const date = new Date(excelEpoch.getTime() + days * 24 * 60 * 60 * 1000);
          
          // Format: YYYY-MM-DD
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
        } catch (e) {
          console.warn("Fehler bei Datumskonvertierung:", value, e);
          return "";
        }
      }
      
      return "";
    };
    
    newRow.Start = formatExcelDate(newRow.Start);
    newRow.Ende = formatExcelDate(newRow.Ende);
    newRow.LetzteInspektion = formatExcelDate(newRow.LetzteInspektion);

    // Ensure Kunde is set (falls nicht direkt vorhanden, aus Vorname + Nachname)
    if (!newRow.Kunde && newRow.Vorname && newRow.Nachname) {
      newRow.Kunde = `${newRow.Vorname} ${newRow.Nachname}`;
    }

    // Debug: Zeige ServiceBudget vor Normalisierung (nur für erste 3 Zeilen)
    if (rowIndex <= 3) {
      console.log(`🔍 ImportModal Zeile ${rowIndex}: ServiceBudget vor Normalisierung:`, {
        raw: newRow.ServiceBudget,
        type: typeof newRow.ServiceBudget,
        colIndex: colIndices.serviceBudget
      });
    }
    
    const normalizedBudget = normalizeServiceBudget(newRow.ServiceBudget);
    newRow.ServiceBudget = normalizedBudget.display;
    
    // Debug: Zeige ServiceBudget nach Normalisierung
    if (rowIndex <= 3) {
      console.log(`✅ ImportModal Zeile ${rowIndex}: ServiceBudget nach Normalisierung:`, normalizedBudget);
    }

    // Set default status and history
    newRow.Status = newRow.Status || "Nicht kontaktiert";
    newRow.Historie = newRow.Historie || [];

    rows.push(newRow);
  }
  return rows;
}

async function parseDeutscheDienstrad(data) {
  const rows = [];
  
  // Erste Zeile ist der Header
  const headerRow = data[0] || [];
  
  // Finde Spalten-Indizes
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
    draNr: findColumnIndex(["dra-nr", "dra nr", "dra"]),
    angNr: findColumnIndex(["ang-nr", "ang nr", "ang"]),
    vorname: findColumnIndex(["mitarbeiter-vorname", "vorname", "vname"]),
    nachname: findColumnIndex(["mitarbeiter-nachname", "nachname", "nname"]),
    firma: findColumnIndex(["firma", "unternehmen", "company"]),
    marke: findColumnIndex(["marke", "brand"]),
    modell: findColumnIndex(["modell", "produkt", "model"]),
    rahmennummer: findColumnIndex(["rahmennummer", "rahmen", "rahmen-nr"]),
    datum: findColumnIndex(["datum", "date"]),
    status: findColumnIndex(["status"]),
    preis: findColumnIndex(["preis", "kaufpreis", "price"]),
  };
  
  console.log("🔍 Deutsche Dienstrad: Gefundene Spalten-Indizes:", colIndices);
  
  // Lade Warenwirtschaftsdatei für Ergänzung (falls verfügbar)
  let warenwirtschaftData = null;
  try {
    const response = await fetch('/wecycle_umsatz_leasingDD.csv');
    if (response.ok) {
      const csvText = await response.text();
      const lines = csvText.split('\n').filter(line => line.trim());
      if (lines[0] && lines[0].startsWith('sep=')) {
        lines.shift();
      }
      
      // Parse Warenwirtschaftsdatei
      warenwirtschaftData = {};
      const wwHeader = lines[0]?.split(';').map(h => h.replace(/"/g, '').trim()) || [];
      
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(';').map(v => v.replace(/^"|"$/g, '').trim());
        const row = {};
        wwHeader.forEach((h, idx) => {
          row[h] = values[idx] || '';
        });
        
        // Erstelle Index über Name + Telefon + Straße
        const vorname = (row['L-Vorname'] || '').trim();
        const nachname = (row['L-Name'] || '').trim();
        const telefon = (row['R-Tel.'] || row['L-Tel'] || '').trim();
        const strasse = (row['L-Str'] || '').trim();
        const rahmennummer = (row['Rahmennummer'] || '').trim();
        
        // Normalisiere für Vergleich
        const normalize = (str) => String(str || '').toLowerCase().trim().replace(/[^\w\s]/g, '').replace(/\s+/g, ' ');
        const normalizePhone = (str) => String(str || '').replace(/\D/g, '');
        
        const nameKey = normalize(`${vorname} ${nachname}`);
        const phoneKey = normalizePhone(telefon);
        const streetKey = normalize(strasse);
        
        // Speichere Daten
        if (nameKey || rahmennummer) {
          const key = rahmennummer || `${nameKey}|${phoneKey}|${streetKey}`;
          warenwirtschaftData[key] = {
            Vorname: vorname,
            Nachname: nachname,
            Telefon: telefon,
            Straße: strasse,
            PLZ: (row['L-PLZ'] || '').trim(),
            Ort: (row['L-Ort'] || '').trim(),
            Email: (row['E-Mail'] || '').trim(),
            Rahmennummer: rahmennummer,
          };
        }
      }
      console.log(`✅ Warenwirtschaftsdatei geladen: ${Object.keys(warenwirtschaftData).length} Einträge`);
    }
  } catch (err) {
    console.warn("⚠️ Konnte Warenwirtschaftsdatei nicht laden:", err);
  }
  
  // Verarbeite Datenzeilen
  for (let rowIndex = 1; rowIndex < data.length; rowIndex++) {
    const row = data[rowIndex];
    if (!row || row.length === 0) continue;
    
    const newRow = {};
    
    // Lese Deutsche Dienstrad Daten
    if (colIndices.draNr >= 0) newRow.OrderID = String(row[colIndices.draNr] || "").trim();
    if (colIndices.vorname >= 0) newRow.Vorname = String(row[colIndices.vorname] || "").trim();
    if (colIndices.nachname >= 0) newRow.Nachname = String(row[colIndices.nachname] || "").trim();
    if (colIndices.firma >= 0) newRow.Unternehmen = String(row[colIndices.firma] || "").trim();
    if (colIndices.marke >= 0) newRow.Marke = String(row[colIndices.marke] || "").trim();
    if (colIndices.modell >= 0) newRow.Produkt = String(row[colIndices.modell] || "").trim();
    if (colIndices.rahmennummer >= 0) newRow.Rahmennummer = String(row[colIndices.rahmennummer] || "").trim();
    // Parse Startdatum - unterstützt verschiedene Formate
    let startDate = "";
    if (colIndices.datum >= 0) {
      const datumStr = String(row[colIndices.datum] || "").trim();
      if (datumStr) {
        // Format 1: ISO-Format "2025-11-20" oder "2025-11-20T23:00:00.000000Z"
        if (/^\d{4}-\d{2}-\d{2}/.test(datumStr)) {
          startDate = datumStr.split('T')[0];
        }
        // Format 2: DE-Format "2.9.2025" oder "02.09.2025"
        else if (/^\d{1,2}\.\d{1,2}\.\d{4}/.test(datumStr)) {
          const match = datumStr.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
          if (match) {
            const day = match[1].padStart(2, '0');
            const month = match[2].padStart(2, '0');
            const year = match[3];
            startDate = `${year}-${month}-${day}`;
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
            }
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
    
    newRow.Start = normalizeDate(startDate); // Immer ISO-Format (YYYY-MM-DD)
    newRow.Ende = normalizeDate(endDate); // Immer ISO-Format (YYYY-MM-DD)
    
    // Setze Anbieter
    newRow.Anbieter = "Deutsche Dienstrad";
    
    // Setze Kunde aus Vorname + Nachname
    if (newRow.Vorname || newRow.Nachname) {
      newRow.Kunde = `${newRow.Vorname || ""} ${newRow.Nachname || ""}`.trim();
    }
    
    // Ergänze mit Daten aus Warenwirtschaftsdatei
    if (warenwirtschaftData) {
      const normalize = (str) => String(str || '').toLowerCase().trim().replace(/[^\w\s]/g, '').replace(/\s+/g, ' ');
      const normalizePhone = (str) => String(str || '').replace(/\D/g, '');
      
      let matchedData = null;
      
      // Strategie 1: Rahmennummer
      if (newRow.Rahmennummer) {
        matchedData = warenwirtschaftData[newRow.Rahmennummer];
      }
      
      // Strategie 2: Name
      if (!matchedData && newRow.Kunde) {
        const nameKey = normalize(newRow.Kunde);
        for (const [key, data] of Object.entries(warenwirtschaftData)) {
          const dataName = normalize(`${data.Vorname} ${data.Nachname}`);
          if (dataName === nameKey || nameKey.includes(dataName) || dataName.includes(nameKey)) {
            matchedData = data;
            break;
          }
        }
      }
      
      // Ergänze fehlende Daten
      if (matchedData) {
        if (!newRow.Telefon && matchedData.Telefon) newRow.Telefon = matchedData.Telefon;
        if (!newRow.Email && matchedData.Email) newRow.Email = matchedData.Email;
        if (!newRow.PLZ && matchedData.PLZ) newRow.PLZ = matchedData.PLZ;
        if (!newRow.Ort && matchedData.Ort) newRow.Ort = matchedData.Ort;
      }
    }
    
    // Setze Standardwerte
    newRow.Status = newRow.Status || "Nicht kontaktiert";
    newRow.Historie = newRow.Historie || [];
    
    rows.push(newRow);
  }
  
  return rows;
}

async function parseEurorad(data) {
  const rows = [];
  
  // Erste Zeile ist der Header
  const headerRow = data[0] || [];
  
  // Finde Spalten-Indizes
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
      "budget"
    ]),
    kundennummer: findColumnIndex(["personalnummer", "kundennummer", "kdnr", "kunden-nr", "kundennr", "kunde portalnummer"]),
    vorname: findColumnIndex(["vorname", "vname"]),
    nachname: findColumnIndex(["nachname", "nname"]),
    ort: findColumnIndex(["stadt", "ort", "wohnort"]),
    plz: findColumnIndex(["postleitzahl", "plz", "postleitz"]),
    telefon: findColumnIndex(["mobiltelefon", "telefon", "tel", "phone", "telefonnummer", "rufnummer"]), // WICHTIG: Mobiltelefon zuerst!
    email: findColumnIndex(["e-mail-adresse mitarbeitende", "e-mail", "email", "mail"]),
    leasingrate: findColumnIndex(["monatl. leasingrate (netto)", "gesamtrate monatlich (netto)", "leasingrate", "rate", "monatlich", "monatsrate", "miete"]),
    rahmennummer: findColumnIndex(["rahmennummer", "rahmen", "rahmen-nr", "rahmen nr"]),
    unternehmen: findColumnIndex(["kunde firmenname", "unternehmen", "firma", "company"]),
    marke: findColumnIndex(["hersteller", "marke", "brand"]),
    fahrradtyp: findColumnIndex(["fahrradtyp", "typ", "bike type", "radtyp"]),
    status: findColumnIndex(["status der überlassungsvereinbarung", "status"]), // WICHTIG: Status der Überlassungsvereinbarung zuerst!
  };
  
  console.log("🔍 Eurorad: Gefundene Spalten-Indizes:", colIndices);
  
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
      
      // ISO-Format
      if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
        return trimmed.split('T')[0];
      }
      
      // DE-Format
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
  for (let rowIndex = 1; rowIndex < data.length; rowIndex++) {
    const row = data[rowIndex];
    if (!row || row.length === 0) continue;
    
    const newRow = {};
    
    // OrderID ist erforderlich
    if (colIndices.auftrag >= 0) {
      newRow.OrderID = String(row[colIndices.auftrag] || "").trim();
    }
    
    // Fallback für OrderID
    if (!newRow.OrderID || newRow.OrderID === "") {
      if (colIndices.rahmennummer >= 0 && row[colIndices.rahmennummer]) {
        newRow.OrderID = `EUR-${String(row[colIndices.rahmennummer]).trim()}`;
      } else {
        console.warn(`⚠️ Zeile ${rowIndex + 1}: Keine OrderID, überspringe`);
        continue;
      }
    }
    
    // WICHTIG: Prüfe ob Zeile leer ist
    const vorname = colIndices.vorname >= 0 ? String(row[colIndices.vorname] || "").trim() : "";
    const nachname = colIndices.nachname >= 0 ? String(row[colIndices.nachname] || "").trim() : "";
    const rahmennummer = colIndices.rahmennummer >= 0 ? String(row[colIndices.rahmennummer] || "").trim() : "";
    
    // Überspringe leere Zeilen
    if (!vorname && !nachname && !rahmennummer && !newRow.OrderID) {
      continue;
    }
    
    // Setze Vorname und Nachname
    if (colIndices.vorname >= 0) newRow.Vorname = vorname;
    if (colIndices.nachname >= 0) newRow.Nachname = nachname;
    
    // Setze Kunde aus Vorname + Nachname
    if (vorname || nachname) {
      newRow.Kunde = `${vorname} ${nachname}`.trim();
    } else if (colIndices.kunde >= 0) {
      newRow.Kunde = String(row[colIndices.kunde] || "").trim();
    }
    
    // WICHTIG: Produkt = Fahrradmodell (Spalte 14 = Index 13), NICHT Fahrradtyp!
    // TEST BESTÄTIGT: Spalte 14 hat "Fahrradmodell"
    let modellValue = "";
    // Prüfe zuerst direkt Index 13 (Spalte 14 = "Fahrradmodell")
    if (row.length > 13 && row[13] !== undefined && row[13] !== null) {
      modellValue = String(row[13]).trim();
    }
    // Falls leer, versuche Header-basierte Suche
    if ((!modellValue || modellValue === "None" || modellValue === "null") && colIndices.modell >= 0 && row.length > colIndices.modell) {
      const headerValue = String(row[colIndices.modell] || "").trim();
      if (headerValue && headerValue !== "None" && headerValue !== "null") {
        modellValue = headerValue;
      }
    }
    // Setze Produkt wenn vorhanden
    if (modellValue && modellValue !== "" && modellValue !== "None" && modellValue !== "null" && modellValue.toLowerCase() !== "ebike") {
      newRow.Produkt = modellValue;
    }
    
    // Fahrradtyp separat
    if (colIndices.fahrradtyp >= 0) {
      newRow.Fahrradtyp = String(row[colIndices.fahrradtyp] || "").trim();
    }
    
    // Ort und PLZ separat
    if (colIndices.ort >= 0) {
      const ortValue = String(row[colIndices.ort] || "").trim();
      const ortParts = ortValue.split(/\s+/);
      if (ortParts.length > 1 && /^\d{5}$/.test(ortParts[0])) {
        newRow.PLZ = ortParts[0];
        newRow.Ort = ortParts.slice(1).join(" ");
      } else {
        newRow.Ort = ortValue;
      }
    }
    
    if (colIndices.plz >= 0) {
      const plzValue = row[colIndices.plz];
      const plzStr = String(plzValue || "").trim();
      if (plzStr && !newRow.PLZ) {
        newRow.PLZ = plzStr.replace(/,\s*00$/, "").replace(/\.0+$/, "");
      }
    }
    
    // Telefon - WICHTIG: Spalte 34 (Excel) = Index 33 (Array), Spalte 35 (Excel) = Index 34 (Array)
    // TEST BESTÄTIGT: Spalte 34 hat "Telefon", Spalte 35 hat "Mobiltelefon"
    let telefonValue = "";
    // Prüfe zuerst direkt Index 33 (Spalte 34 = "Telefon")
    if (row.length > 33 && row[33] !== undefined && row[33] !== null) {
      telefonValue = String(row[33]).trim();
    }
    // Falls leer oder "None", versuche Mobiltelefon (Spalte 35 = Index 34)
    if ((!telefonValue || telefonValue === "None" || telefonValue === "null") && row.length > 34 && row[34] !== undefined && row[34] !== null) {
      const mobilValue = String(row[34]).trim();
      if (mobilValue && mobilValue !== "None" && mobilValue !== "null") {
        telefonValue = mobilValue;
      }
    }
    // Falls immer noch leer, versuche Header-basierte Suche
    if ((!telefonValue || telefonValue === "None" || telefonValue === "null") && colIndices.telefon >= 0 && row.length > colIndices.telefon) {
      const headerValue = String(row[colIndices.telefon] || "").trim();
      if (headerValue && headerValue !== "None" && headerValue !== "null") {
        telefonValue = headerValue;
      }
    }
    // Setze Telefon wenn vorhanden und es eine Telefonnummer ist
    if (telefonValue && telefonValue !== "None" && telefonValue !== "null" && /\d/.test(telefonValue) && telefonValue.length >= 8) {
      // Filtere nur offensichtlich falsche Werte
      if (!telefonValue.toLowerCase().includes("cube") && 
          !telefonValue.toLowerCase().includes("haibike") &&
          !telefonValue.toLowerCase().includes("hersteller") &&
          !telefonValue.toLowerCase().includes("fahrrad") &&
          !/^\d{5}$/.test(telefonValue)) { // Keine PLZ
        newRow.Telefon = telefonValue;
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
    
    if (colIndices.rahmennummer >= 0) newRow.Rahmennummer = rahmennummer;
    if (colIndices.unternehmen >= 0) newRow.Unternehmen = String(row[colIndices.unternehmen] || "").trim();
    
    // Marke - prüfe ob es wirklich eine Marke ist
    if (colIndices.marke >= 0) {
      const markeValue = String(row[colIndices.marke] || "").trim();
      if (markeValue && markeValue.toLowerCase() !== "ebike" && !/\d{5}/.test(markeValue)) {
        newRow.Marke = markeValue;
      }
    }
    
    // Parse Daten
    if (colIndices.start >= 0) {
      newRow.Start = formatExcelDate(row[colIndices.start]);
    }
    if (colIndices.ende >= 0) {
      newRow.Ende = formatExcelDate(row[colIndices.ende]);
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
    
    // ServiceBudget
    if (colIndices.serviceBudget >= 0) {
      const rawValue = row[colIndices.serviceBudget];
      if (rawValue !== undefined && rawValue !== null && rawValue !== "") {
        newRow.ServiceBudget = typeof rawValue === "number" ? rawValue : String(rawValue).trim();
      }
    }
    
    // Normalisiere ServiceBudget
    const normalizedBudget = normalizeServiceBudget(newRow.ServiceBudget);
    newRow.ServiceBudget = normalizedBudget.display;
    
    // Setze Anbieter
    newRow.Anbieter = "Eurorad";
    
    // Setze Kunde aus Vorname + Nachname falls nicht vorhanden
    if (!newRow.Kunde && (newRow.Vorname || newRow.Nachname)) {
      newRow.Kunde = `${newRow.Vorname || ""} ${newRow.Nachname || ""}`.trim();
    }
    
    // Setze Standardwerte
    newRow.Status = newRow.Status || "Nicht kontaktiert";
    newRow.Historie = newRow.Historie || [];
    
    rows.push(newRow);
  }
  
  return rows;
}

function parseBikeleasing(data) {
  const rows = [];
  
  // Erste Zeile ist der Header - finde Spalten-Indizes
  const headerRow = data[0] || [];
  
  // Finde Spalten-Indizes basierend auf Header-Text (case-insensitive)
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
  
  // Mappe Header-Namen zu Spalten-Indizes (flexibel für Bikeleasing-Format)
  const colIndices = {
    auftrag: findColumnIndex(["auftrag", "order", "orderid", "bestellnummer", "vertragsnummer", "vertrag"]),
    kunde: findColumnIndex(["vor- und nachname", "vor und nachname", "kunde", "name", "kundenname", "nachname"]),
    modell: findColumnIndex(["modell", "produkt", "model", "fahrrad", "bike"]),
    start: findColumnIndex(["datum genehmigung", "genehmigung", "start", "beginn", "vertragsbeginn", "leasingbeginn"]),
    ende: findColumnIndex(["datum leasingende", "leasingende", "leasing ende", "ende", "enddatum", "vertragsende"]),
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
      "offene inspektionen"
    ]),
    kundennummer: findColumnIndex(["kundennummer", "kdnr", "kunden-nr", "kundennr"]),
    vorname: findColumnIndex(["vorname", "vname"]),
    nachname: findColumnIndex(["nachname", "nname"]),
    ort: findColumnIndex(["ort", "stadt", "wohnort"]),
    plz: findColumnIndex(["plz", "postleitzahl", "postleitz"]),
    telefon: findColumnIndex(["telefon", "tel", "phone", "telefonnummer"]),
    email: findColumnIndex(["e-mail", "email", "mail"]),
    leasingrate: findColumnIndex(["leasingrate", "rate", "monatlich", "monatsrate"]),
    rahmennummer: findColumnIndex(["rahmennummer", "rahmen", "rahmen-nr", "rahmen nr", "rahmen-nummer"]),
    unternehmen: findColumnIndex(["unternehmen", "firma", "company"]),
    marke: findColumnIndex(["marke", "brand", "hersteller"]),
    fahrradtyp: findColumnIndex(["fahrradtyp", "typ", "bike type", "radtyp"]),
    anbieter: findColumnIndex(["anbieter", "provider", "vendor", "leasinganbieter", "leasing-anbieter"]),
  };
  
  console.log("🔍 Bikeleasing: Gefundene Spalten-Indizes:", colIndices);
  console.log("📋 Bikeleasing: Header-Zeile:", headerRow);
  
  // Prüfe ob wichtige Spalten gefunden wurden
  if (colIndices.auftrag === -1) {
    console.warn("⚠️ WICHTIG: OrderID/Auftrag-Spalte nicht gefunden! Header:", headerRow);
  }
  
  // Verarbeite Datenzeilen (ab Zeile 1, da Zeile 0 der Header ist)
  for (let rowIndex = 1; rowIndex < data.length; rowIndex++) {
    const row = data[rowIndex];
    if (!row || row.length === 0) continue; // Überspringe leere Zeilen
    
    const newRow = {};
    
    // Mappe Spalten basierend auf gefundenen Indizes
    // WICHTIG: OrderID ist erforderlich
    if (colIndices.auftrag >= 0) {
      newRow.OrderID = String(row[colIndices.auftrag] || "").trim();
    } else {
      console.warn(`⚠️ Bikeleasing Zeile ${rowIndex + 1}: Keine OrderID-Spalte gefunden, überspringe`);
      continue;
    }
    
    // Prüfe ob OrderID leer ist
    if (!newRow.OrderID || newRow.OrderID === "") {
      console.warn(`⚠️ Bikeleasing Zeile ${rowIndex + 1}: OrderID ist leer, überspringe`);
      continue;
    }
    if (colIndices.kunde >= 0) newRow.Kunde = String(row[colIndices.kunde] || "").trim();
    if (colIndices.modell >= 0) newRow.Produkt = String(row[colIndices.modell] || "").trim();
    if (colIndices.start >= 0) newRow.Start = row[colIndices.start];
    if (colIndices.ende >= 0) newRow.Ende = row[colIndices.ende];
    if (colIndices.inspektion >= 0) newRow.LetzteInspektion = row[colIndices.inspektion];
    if (colIndices.serviceBudget >= 0) {
      const rawValue = row[colIndices.serviceBudget];
      if (rawValue !== undefined && rawValue !== null && rawValue !== "") {
        newRow.ServiceBudget = typeof rawValue === "number" ? rawValue : String(rawValue).trim();
      } else {
        newRow.ServiceBudget = undefined;
      }
    }
    if (colIndices.kundennummer >= 0) newRow.Kundennummer = String(row[colIndices.kundennummer] || "").trim();
    if (colIndices.vorname >= 0) newRow.Vorname = String(row[colIndices.vorname] || "").trim();
    if (colIndices.nachname >= 0) newRow.Nachname = String(row[colIndices.nachname] || "").trim();
    if (colIndices.ort >= 0) newRow.Ort = String(row[colIndices.ort] || "").trim();
    if (colIndices.plz >= 0) newRow.PLZ = String(row[colIndices.plz] || "").trim();
    if (colIndices.telefon >= 0) newRow.Telefon = String(row[colIndices.telefon] || "").trim();
    if (colIndices.email >= 0) newRow.Email = String(row[colIndices.email] || "").trim();
    if (colIndices.leasingrate >= 0) newRow.Leasingrate = parseFloat(row[colIndices.leasingrate]) || 0;
    if (colIndices.rahmennummer >= 0) newRow.Rahmennummer = String(row[colIndices.rahmennummer] || "").trim();
    if (colIndices.unternehmen >= 0) newRow.Unternehmen = String(row[colIndices.unternehmen] || "").trim();
    if (colIndices.marke >= 0) newRow.Marke = String(row[colIndices.marke] || "").trim();
    if (colIndices.fahrradtyp >= 0) newRow.Fahrradtyp = String(row[colIndices.fahrradtyp] || "").trim();
    
    // WICHTIG: Anbieter ist IMMER "Bikeleasing Service" für Bikeleasing.xlsx Dateien
    // Die Datei "Bikeleasing.xlsx" enthält IMMER Daten von Bikeleasing Service
    // "Händler" ist NICHT der Anbieter, sondern der Händler (z.B. "Nico Ockengfels")
    // Wenn die Datei "Bikeleasing.xlsx" heißt, ist der Anbieter IMMER "Bikeleasing Service"
    newRow.Anbieter = "Bikeleasing Service";

    // Clean up and format dates (verbesserte Version für alle Datumsformate)
    const formatExcelDate = (value) => {
      if (!value && value !== 0) return "";
      
      // Wenn bereits Date-Objekt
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
      
      // Wenn String: Prüfe verschiedene Datumsformate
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
      
      // Wenn Zahl: Excel-Datumscode konvertieren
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
          console.warn("Fehler bei Excel-Datumskonvertierung:", value, e);
          return "";
        }
      }
      
      return "";
    };
    
    newRow.Start = formatExcelDate(newRow.Start);
    newRow.Ende = formatExcelDate(newRow.Ende);
    newRow.LetzteInspektion = formatExcelDate(newRow.LetzteInspektion);

    // Ensure Kunde is set (falls nicht direkt vorhanden, aus Vorname + Nachname)
    if (!newRow.Kunde && newRow.Vorname && newRow.Nachname) {
      newRow.Kunde = `${newRow.Vorname} ${newRow.Nachname}`;
    }
    
    const normalizedBudget = normalizeServiceBudget(newRow.ServiceBudget);
    newRow.ServiceBudget = normalizedBudget.display;

    // Set default status and history
    newRow.Status = newRow.Status || "Nicht kontaktiert";
    newRow.Historie = newRow.Historie || [];

    rows.push(newRow);
  }
  return rows;
}

// parseBusinessBike ist jetzt in utils/parseBusinessBike.js ausgelagert
import { parseBusinessBike } from '../utils/parseBusinessBike';

// Re-export für Abwärtskompatibilität
export { parseBusinessBike };

export function ImportModal({ isOpen, onClose, bulkUpsert }) {
  const [file, setFile] = useState(null);
  const [textData, setTextData] = useState("");
  const [parsedData, setParsedData] = useState([]);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    setFile(selectedFile);
    setTextData("");
    setParsedData([]);
    setError(null);

    if (selectedFile) {
      const fileName = selectedFile.name.toLowerCase();
      const isCSV = fileName.endsWith('.csv');
      
      const reader = new FileReader();
      reader.onload = async (evt) => {
        try {
          let data;
          
          if (isCSV) {
            // CSV-Datei parsen
            const text = evt.target.result;
            const lines = text.split('\n').filter(line => line.trim());
            
            // Entferne sep=; Zeile falls vorhanden
            if (lines[0] && lines[0].startsWith('sep=')) {
              lines.shift();
            }
            
            // Parse CSV (Semikolon-getrennt)
            data = lines.map(line => {
              // Einfacher CSV-Parser für Semikolon-getrennte Werte
              const values = [];
              let current = '';
              let inQuotes = false;
              
              for (let i = 0; i < line.length; i++) {
                const char = line[i];
                if (char === '"') {
                  inQuotes = !inQuotes;
                } else if (char === ';' && !inQuotes) {
                  values.push(current.trim());
                  current = '';
                } else {
                  current += char;
                }
              }
              values.push(current.trim());
              return values;
            });
          } else {
            // Excel-Datei parsen
            const bstr = evt.target.result;
            const wb = XLSX.read(bstr, { type: "binary" });
            const wsname = wb.SheetNames[0];
            const ws = wb.Sheets[wsname];
            data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
          }
          
          // Debug: Zeige die ersten Zeilen
          console.log("Header (Zeile 0):", data[0]);
          console.log("Erste Datenzeile (Zeile 1):", data[1]);
          console.log("Anzahl Spalten:", data[0] ? data[0].length : 0);
          console.log("Anzahl Zeilen:", data.length);
          
          // Erkenne Dateityp basierend auf Dateinamen oder Header
          let parsed;
          
          if (fileName.includes('bikeleasing')) {
            console.log("📥 Bikeleasing-Datei erkannt");
            parsed = parseBikeleasing(data.slice(1)); // Skip header row
          } else if (fileName.includes('deutsche') || fileName.includes('dienstrad')) {
            console.log("📥 Deutsche Dienstrad-Datei erkannt");
            parsed = await parseDeutscheDienstrad(data);
          } else if (fileName.includes('eurorad')) {
            console.log("📥 Eurorad-Datei erkannt");
            parsed = await parseEurorad(data);
          } else if (fileName.includes('dealer-statistics-report') || fileName.includes('businessbike') || fileName.includes('busibusinessbike') || fileName.includes('businessbike_zusammengefuehrt')) {
            console.log("📥 BusinessBike-Datei erkannt");
            parsed = await parseBusinessBike(data);
          } else {
            console.log("📥 Jobrad-Datei erkannt (Standard)");
            parsed = parseJobrad(data.slice(1)); // Skip header row
          }
          
          console.log("Geparste Daten (erste 3):", parsed.slice(0, 3));
          setParsedData(parsed);
        } catch (e) {
          setError(`Fehler beim Lesen der Datei: ${e.message}`);
          console.error(e);
        }
      };
      
      if (isCSV) {
        reader.readAsText(selectedFile, 'UTF-8');
      } else {
        reader.readAsBinaryString(selectedFile);
      }
    }
  };

  const handleTextChange = (e) => {
    const text = e.target.value;
    setTextData(text);
    setFile(null);
    setParsedData([]);
    setError(null);

    if (text.trim()) {
      try {
        const rows = text.trim().split("\n").map(line => line.split("\t"));
        // Für Text-Import: Standardmäßig Jobrad verwenden (kann später erweitert werden)
        const parsed = parseJobrad(rows.slice(1)); // Skip header row
        setParsedData(parsed);
      } catch (e) {
        setError("Fehler beim Parsen der Textdaten.");
        console.error(e);
      }
    }
  };

  const handleImport = () => {
    if (parsedData.length > 0) {
      bulkUpsert(parsedData);
      onClose();
      setFile(null);
      setTextData("");
      setParsedData([]);
      setError(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <h2>Datenimport</h2>
          <button className="btn btn-ghost" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal-content">
          <p className="text-sm text-muted mb-lg">
            Importieren Sie neue oder aktualisierte Vertragsdaten. Die Daten werden mit bestehenden Verträgen abgeglichen (OrderID, Rahmennummer, E-Mail).
          </p>

          <div className="form-group">
            <div className="form-label">1. Excel-Datei hochladen (.xlsx) oder CSV (.csv)</div>
            <input type="file" accept=".xlsx,.csv" onChange={handleFileChange} />
          </div>

          <div className="form-group mt-lg">
            <div className="form-label">2. Oder Textdaten einfügen (Tab-getrennt)</div>
            <textarea
              className="textarea"
              rows="5"
              placeholder="Fügen Sie hier die Daten ein (z.B. aus Excel kopiert)"
              value={textData}
              onChange={handleTextChange}
            ></textarea>
          </div>

          {error && <div className="text-red mt-sm">{error}</div>}

          {parsedData.length > 0 && (
            <div className="mt-lg">
              <h3 className="text-md font-semibold">Vorschau ({parsedData.length} Zeilen)</h3>
              <div className="table-wrapper" style={{ maxHeight: "200px", overflowY: "auto" }}>
                <table className="table table-sm">
                  <thead>
                    <tr>
                      <th>Kunde</th>
                      <th>OrderID</th>
                      <th>Start</th>
                      <th>Ende</th>
                      <th>Rahmennummer</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedData.slice(0, 10).map((d, i) => (
                      <tr key={i}>
                        <td>{d.Kunde}</td>
                        <td>{d.OrderID}</td>
                        <td>{d.Start}</td>
                        <td>{d.Ende}</td>
                        <td>{d.Rahmennummer}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-sm text-muted mt-sm">
                {parsedData.length > 10 && `... und ${parsedData.length - 10} weitere Zeilen.`}
              </p>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>
            Abbrechen
          </button>
          <button
            className="btn btn-primary"
            onClick={handleImport}
            disabled={parsedData.length === 0}
          >
            Import ausführen ({parsedData.length} Verträge)
          </button>
        </div>
      </div>
    </div>
  );
}
