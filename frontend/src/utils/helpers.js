// src/utils/helpers.js

export const VENDORS = [
  "JobRad",
  "Businessbike",
  "Bikeleasing Service",
  "Kazenmaier",
  "Eurorad",
  "mein-dienstrad.de",
  "Lease-A-Bike",
  "Company Bike",
  "AMS-Gruppe",
  "Beovelo",
  "dein-Jobbike",
  "Deutsche Dienstrad",
];

export const STATUS_OPTIONS = [
  { key: "Nicht kontaktiert", bg: "#e5e7eb", fg: "#374151" },
  { key: "Angerufen – Rückruf geplant", bg: "#fef3c7", fg: "#92400e" },
  { key: "Beratungstermin vereinbart", bg: "#e0e7ff", fg: "#3730a3" },
  { key: "Beratung durchgeführt", bg: "#ddd6fe", fg: "#5b21b6" },
  { key: "Angebot geschickt", bg: "#dbeafe", fg: "#1e40af" },
  { key: "In Bearbeitung", bg: "#dbeafe", fg: "#1e40af" },
  { key: "Angerufen – kein Interesse", bg: "#fee2e2", fg: "#991b1b" },
  { key: "Abgeschlossen", bg: "#dcfce7", fg: "#166534" },
];

/**
 * Prüft, ob ein Vertrag "In Bearbeitung" ist
 * Ein Vertrag ist "In Bearbeitung", wenn er:
 * - NICHT "Nicht kontaktiert" ist
 * - NICHT "Abgeschlossen" ist
 * - NICHT "Angerufen – kein Interesse" ist
 * @param {string} status - Der Status des Vertrags
 * @returns {boolean} - true wenn der Vertrag in Bearbeitung ist
 */
export function isInProgress(status) {
  if (!status) return false;
  
  const inactiveStatuses = [
    "Nicht kontaktiert",
    "Abgeschlossen",
    "Angerufen – kein Interesse"
  ];
  
  return !inactiveStatuses.includes(status);
}

/**
 * Prüft, ob ein Vertrag abgeschlossen oder uninteressant ist
 * Diese Verträge sollten aus der Arbeitsliste herausgefiltert werden
 * @param {string} status - Der Status des Vertrags
 * @returns {boolean} - true wenn der Vertrag abgeschlossen/uninteressant ist
 */
export function isCompletedOrNoInterest(status) {
  if (!status) return false;
  
  const completedStatuses = [
    "Abgeschlossen",
    "Angerufen – kein Interesse"
  ];
  
  return completedStatuses.includes(status);
}

export const SERVICE_STATUS_OPTIONS = [
  { key: "Nicht kontaktiert", bg: "#e5e7eb", fg: "#374151" },
  { key: "Inspektion geplant", bg: "#e0e7ff", fg: "#3730a3" },
  { key: "Kleinreparatur geplant", bg: "#fef3c7", fg: "#92400e" },
  { key: "Großreparatur geplant", bg: "#fed7aa", fg: "#9a3412" },
  { key: "In Bearbeitung", bg: "#dbeafe", fg: "#1e40af" },
  { key: "Wartet auf Teile", bg: "#fce7f3", fg: "#9f1239" },
  { key: "Abgeschlossen", bg: "#dcfce7", fg: "#166534" },
];

/**
 * Kombinierte Status-Liste für beide Modi (normal und service)
 * Enthält alle Status-Optionen aus beiden Listen, ohne Duplikate
 */
export const COMBINED_STATUS_OPTIONS = (() => {
  const statusMap = new Map();
  
  // Füge alle normalen Status hinzu
  STATUS_OPTIONS.forEach(option => {
    statusMap.set(option.key, option);
  });
  
  // Füge alle Service-Status hinzu (überschreibt Duplikate mit Service-Version)
  SERVICE_STATUS_OPTIONS.forEach(option => {
    statusMap.set(option.key, option);
  });
  
  // Konvertiere Map zurück zu Array, sortiert
  return Array.from(statusMap.values()).sort((a, b) => {
    // Sortiere: "Nicht kontaktiert" zuerst, dann alphabetisch
    if (a.key === "Nicht kontaktiert") return -1;
    if (b.key === "Nicht kontaktiert") return 1;
    return a.key.localeCompare(b.key, "de");
  });
})();

export function daysUntil(dateStr) {
  if (!dateStr) return undefined;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return undefined;
  const today = new Date();
  const diffMs = d.setHours(0, 0, 0, 0) - today.setHours(0, 0, 0, 0);
  return Math.round(diffMs / 86400000);
}

export function daysSince(dateStr) {
  if (!dateStr) return undefined;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return undefined;
  const today = new Date();
  const diffMs = today.setHours(0, 0, 0, 0) - d.setHours(0, 0, 0, 0);
  return Math.round(diffMs / 86400000);
}

/**
 * Prüft, ob ein Vertrag als "kritisch" gilt
 * Ein Vertrag ist kritisch, wenn:
 * - Das Leasingende in den nächsten 30 Tagen liegt (0 bis 30 Tage)
 * - ODER das Leasingende bis zu 30 Tage überschritten wurde (-30 bis 0 Tage)
 * Verträge, die mehr als 30 Tage nach Ende sind, gelten NICHT mehr als kritisch
 * @param {string} endDate - Das Leasingende-Datum
 * @returns {boolean} - true wenn der Vertrag kritisch ist
 */
export function isCriticalContract(endDate) {
  const days = daysUntil(endDate);
  if (days == null) return false;
  // Kritisch: Von 30 Tage VOR Ende bis 30 Tage NACH Ende
  return days >= -30 && days <= 30;
}

/**
 * Prüft, ob ein Vertrag mehr als X Tage nach Ende ist (und daher als "alt/abgelaufen" gilt)
 * @param {string} endDate - Das Leasingende-Datum
 * @param {number} daysAfterEnd - Anzahl Tage nach Ende (Standard: 30)
 * @returns {boolean} - true wenn der Vertrag mehr als X Tage nach Ende ist
 */
export function isContractExpired(endDate, daysAfterEnd = 30) {
  const days = daysUntil(endDate);
  if (days == null) return false;
  return days < -daysAfterEnd;
}

/**
 * Erstellt einen eindeutigen Schlüssel für einen Kunden basierend auf mehreren Feldern
 * @param {object} contract - Der Vertrag
 * @returns {string} - Eindeutiger Kunden-Schlüssel
 */
export function getCustomerKey(contract) {
  if (!contract) return null;
  
  // Normalisiere Felder für Vergleich
  const normalize = (str) => {
    if (!str) return "";
    return String(str).toLowerCase().trim().replace(/\s+/g, " ");
  };
  
  // Priorität 1: E-Mail (am zuverlässigsten)
  if (contract.Email) {
    const email = normalize(contract.Email);
    if (email.includes("@")) {
      return `email:${email}`;
    }
  }
  
  // Priorität 2: Name + PLZ + Ort (sehr zuverlässig)
  const name = normalize(contract.Kunde || `${contract.Vorname || ""} ${contract.Nachname || ""}`.trim());
  const plz = normalize(contract.PLZ || "");
  const ort = normalize(contract.Ort || "");
  
  if (name && (plz || ort)) {
    return `name:${name}|plz:${plz}|ort:${ort}`;
  }
  
  // Priorität 3: Nur Name (weniger zuverlässig, aber besser als nichts)
  if (name) {
    return `name:${name}`;
  }
  
  // Fallback: Kundennummer (falls vorhanden)
  if (contract.Kundennummer) {
    return `kundennummer:${normalize(contract.Kundennummer)}`;
  }
  
  // Letzter Fallback: OrderID (jeder Vertrag ist einzigartig)
  return `orderid:${contract.OrderID || ""}`;
}

export function isDueWithin(endDate, threshold = 120, { includeOverdue = true } = {}) {
  const d = daysUntil(endDate);
  if (d == null) return false;
  return includeOverdue ? d <= threshold : (d >= 0 && d <= threshold);
}

export function getLeasingUrgencyClass(daysUntilEnd, settings) {
  const red = settings?.leasingDays?.red || 90;
  const orange = settings?.leasingDays?.orange || 120;

  if (daysUntilEnd <= red) return "badge-red";
  if (daysUntilEnd <= orange) return "badge-orange";
  return "badge-green";
}

export function getServiceUrgencyClass(daysSinceStart, settings) {
  const green = settings?.serviceDays?.green || 90;
  const orange = settings?.serviceDays?.orange || 160;
  const red = settings?.serviceDays?.red || 360;

  if (daysSinceStart <= green) return "badge-green";
  if (daysSinceStart <= orange) return "badge-orange";
  if (daysSinceStart <= red) return "badge-red";
  return "badge-gray"; // Over 360 days or no data
}

export function withinRadarWindow(end, settings) {
  const days = daysUntil(end);
  const orange = settings?.leasingDays?.orange || 120;
  const red = settings?.leasingDays?.red || 90;
  // Radar Window ist der Orange-Bereich
  return typeof days === "number" && days > red && days <= orange;
}

export function getStatusStyle(statusKey) {
  const s = STATUS_OPTIONS.find((st) => st.key === statusKey);
  return s || STATUS_OPTIONS[0];
}

export function formatDateTime(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return d.toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Prüft, ob ein Beratungstermin eine Wiedervorlage benötigt
 * @param {string} terminDatum - ISO String des Termindatums
 * @param {string} erinnerung - Erinnerungstyp: "2_hours", "1_day", "2_days", "1_week"
 * @returns {boolean} - true wenn Wiedervorlage fällig ist
 */
export function isReminderDue(terminDatum, erinnerung) {
  if (!terminDatum || !erinnerung) return false;
  
  const termin = new Date(terminDatum);
  if (isNaN(termin.getTime())) return false;
  
  const jetzt = new Date();
  const diffMs = termin.getTime() - jetzt.getTime();
  
  // Konvertiere Erinnerung in Millisekunden
  let reminderMs = 0;
  switch (erinnerung) {
    case "2_hours":
      reminderMs = 2 * 60 * 60 * 1000; // 2 Stunden
      break;
    case "1_day":
      reminderMs = 24 * 60 * 60 * 1000; // 1 Tag
      break;
    case "2_days":
      reminderMs = 2 * 24 * 60 * 60 * 1000; // 2 Tage
      break;
    case "1_week":
      reminderMs = 7 * 24 * 60 * 60 * 1000; // 1 Woche
      break;
    default:
      return false;
  }
  
  // Wiedervorlage ist fällig, wenn der Termin in weniger als der Erinnerungszeit ansteht
  // und noch nicht vorbei ist
  return diffMs > 0 && diffMs <= reminderMs;
}

/**
 * Berechnet die verbleibende Zeit bis zum Termin in einem lesbaren Format
 * @param {string} terminDatum - ISO String des Termindatums
 * @returns {string} - Formatierte Zeitangabe (z.B. "in 2 Stunden", "morgen", "in 3 Tagen")
 */
export function getReminderTimeText(terminDatum) {
  if (!terminDatum) return "";
  
  const termin = new Date(terminDatum);
  if (isNaN(termin.getTime())) return "";
  
  const jetzt = new Date();
  const diffMs = termin.getTime() - jetzt.getTime();
  
  if (diffMs < 0) return "Termin bereits vorbei";
  
  const diffHours = Math.floor(diffMs / (60 * 60 * 1000));
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  
  if (diffHours < 1) {
    const diffMinutes = Math.floor(diffMs / (60 * 1000));
    return diffMinutes <= 0 ? "Jetzt" : `in ${diffMinutes} Minuten`;
  } else if (diffHours < 24) {
    return `in ${diffHours} ${diffHours === 1 ? "Stunde" : "Stunden"}`;
  } else if (diffDays === 1) {
    return "morgen";
  } else if (diffDays < 7) {
    return `in ${diffDays} Tagen`;
  } else {
    return termin.toLocaleDateString("de-DE", {
      weekday: "long",
      day: "numeric",
      month: "long",
      hour: "2-digit",
      minute: "2-digit"
    });
  }
}

export function normalizeServiceBudget(rawValue, { defaultMax = 3 } = {}) {
  // Fallback: Kein Service-Paket vorhanden → "Kein Service-Paket"
  const noServicePackage = { display: "Kein Service-Paket", type: "none", value: null };
  
  // Wenn leer/undefined/null → Kein Service-Paket (nicht "0/3"!)
  if (rawValue === undefined || rawValue === null || rawValue === "") {
    return noServicePackage;
  }

  const valueStr = typeof rawValue === "string" ? rawValue.trim() : String(rawValue).trim();
  if (!valueStr || valueStr === "") {
    return noServicePackage;
  }

  // Debug-Logging für Problemdiagnose (nur wenn Wert vorhanden)
  if (rawValue !== undefined && rawValue !== null && rawValue !== "" && rawValue !== 0) {
    // Reduziere Logging - nur bei Debug-Modus
    // console.log(`🔍 normalizeServiceBudget: Eingabe = "${rawValue}" (Typ: ${typeof rawValue}), valueStr = "${valueStr}"`);
  }

  // 1. Prüfe auf Format "X/Y" (z.B. "3/3", "2/3", "0/3") → Inspektionen
  const slashMatch = valueStr.match(/(\d+)\s*\/\s*(\d+)/);
  if (slashMatch) {
    const open = parseInt(slashMatch[1], 10);
    const max = parseInt(slashMatch[2], 10) || defaultMax;
    const sanitizedOpen = isNaN(open) ? 0 : open;
    const sanitizedMax = isNaN(max) ? defaultMax : max;
    // Reduziere Logging
    // console.log(`✅ normalizeServiceBudget: Format "X/Y" erkannt (Inspektionen): ${sanitizedOpen}/${sanitizedMax}`);
    return {
      display: `${sanitizedOpen}/${sanitizedMax}`,
      type: "inspections",
      value: sanitizedOpen,
    };
  }

  // 2. Extrahiere numerischen Wert
  const numericCandidate = valueStr.replace(/[^0-9,.-]/g, "").replace(",", ".");
  const numericValue = numericCandidate ? parseFloat(numericCandidate) : NaN;
  const hasCurrencyKeywords = /€|eur|full\s*service|budget/i.test(valueStr);

  // 3. LOGIK: Wenn Wert >= 300 ODER Währungsschlüsselwörter → Full Service (Budget)
  // Zahlen >= 300 sind Budgets (z.B. "500", "500€", "302", "300")
  // (302 ist ein Budget, nicht eine Inspektion!)
  if (hasCurrencyKeywords || (!isNaN(numericValue) && numericValue >= 300)) {
    let formattedAmount;
    if (valueStr.includes("€") || /eur/i.test(valueStr)) {
      formattedAmount = valueStr.replace(/eur/gi, "€").trim();
    } else if (!isNaN(numericValue)) {
      formattedAmount = `${numericValue.toLocaleString("de-DE", {
        minimumFractionDigits: numericValue % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
      })} €`;
    } else {
      // Falls numericValue NaN ist, verwende Fallback
      return noServicePackage;
    }

    // Reduziere Logging
    // console.log(`💰 normalizeServiceBudget: Als Full Service Budget interpretiert: ${formattedAmount}`);
    return { display: formattedAmount, type: "budget", value: isNaN(numericValue) ? null : numericValue };
  }

  // 4. LOGIK: Wenn nur eine Zahl zwischen 0 und 3 (z.B. "3", "2", "1", "0") → Inspektionen
  // Zahlen 0-3 sind Inspektionsanzahlen
  if (!isNaN(numericValue) && numericValue >= 0 && numericValue <= defaultMax) {
    const open = Math.max(0, Math.min(defaultMax, Math.floor(numericValue)));
    // Reduziere Logging
    // console.log(`🔧 normalizeServiceBudget: Als Inspektionen interpretiert: ${open}/${defaultMax} (Wert war: ${numericValue})`);
    return { display: `${open}/${defaultMax}`, type: "inspections", value: open };
  }

  // 5. Wenn Zahl zwischen 4 und 499 → Unklar, aber wahrscheinlich Inspektionen mit angepasstem Max
  // (Sollte eigentlich nicht vorkommen, aber für Sicherheit)
  if (!isNaN(numericValue) && numericValue > defaultMax && numericValue < 500) {
    const open = Math.floor(numericValue);
    const max = Math.floor(numericValue);
    // Reduziere Logging
    // console.log(`🔧 normalizeServiceBudget: Als Inspektionen interpretiert (angepasstes Max): ${open}/${max}`);
    return { display: `${open}/${max}`, type: "inspections", value: open };
  }

  // 6. Fallback: Kein Service-Paket
  console.warn(`⚠️ normalizeServiceBudget: Konnte Wert nicht interpretieren, verwende Fallback (kein Service-Paket): "${valueStr}"`);
  return noServicePackage;
}

export function makeDemoContracts() {
  const today = new Date();
  const people = [
    ["Max", "Muster", "München", "80331"],
    ["Anna", "Radler", "Berlin", "10115"],
    ["Tom", "Schmidt", "Hamburg", "20095"],
    ["Lena", "Berg", "Köln", "50667"],
    ["Kai", "Fischer", "Stuttgart", "70173"],
    ["Mia", "Lang", "Dresden", "01067"],
    ["Jonas", "Vogel", "Leipzig", "04109"],
    ["Nina", "Klein", "Hannover", "30159"],
    ["Paul", "Wagner", "Nürnberg", "90402"],
    ["Sophie", "Winter", "Frankfurt", "60311"],
  ];
  const products = [
    "Cube Reaction Hybrid Pro",
    "Specialized Turbo Vado 4.0",
    "Canyon Roadlite 7",
    "Riese & Müller Nevo3",
    "Trek District+ 5",
    "Giant Explore E+ 2",
  ];
  const offsets = [-10, 60, 85, 90, 95, 98, 100, 102, 105, 108, 110, 112, 115, 118, 120, 125, 135, 150, 180, 200, 250, 300, 350, 400];
  const rows = [];

  for (let i = 0; i < 24; i++) {
    const [vorname, nachname, ort, plz] = people[i % people.length];
    const prod = products[i % products.length];
    const vendor = VENDORS[i % VENDORS.length];
    const end = new Date();
    end.setDate(today.getDate() + offsets[i % offsets.length]);
    const start = new Date(end);
    start.setFullYear(end.getFullYear() - 3);

    rows.push({
      Kundennummer: `K-${1000 + i}`,
      OrderID: `O-${5000 + i}`,
      Produkt: prod,
      Vorname: vorname,
      Nachname: nachname,
      Kunde: `${vorname} ${nachname}`,
      Ort: ort,
      PLZ: plz,
      Telefon: [
        "089-123456",
        "030-222333",
        "040-555666",
        "0221-778899",
        "0711-321654",
      ][i % 5],
      Email: `${vorname.toLowerCase()}.${nachname.toLowerCase()}@example.com`,
      Anbieter: vendor,
      Start: start.toISOString().slice(0, 10),
      Ende: end.toISOString().slice(0, 10),
      Leasingrate: String(99 + (i % 6) * 10),
      Mitarbeiter: "",
      Status: "Nicht kontaktiert",
      Notizen: "",
      Historie: [],
      FollowUpDate: "",
    });
  }
  return rows;
}
