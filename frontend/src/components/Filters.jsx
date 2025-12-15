// src/components/Filters.jsx
import React, { useMemo } from "react";
import { VENDORS, STATUS_OPTIONS } from "../utils/helpers";

export function Filters({ vendorFilter, setVendorFilter, statusFilter, setStatusFilter, employeeFilter, setEmployeeFilter, companyFilter, setCompanyFilter, query, setQuery, employees, contracts }) {
  const uniqueCompanies = useMemo(() => {
    const companies = new Set();
    contracts.forEach(c => {
      if (c.Unternehmen) companies.add(c.Unternehmen);
    });
    return ["Alle", ...Array.from(companies).sort()];
  }, [contracts]);

  return (
    <div className="filters-bar">
      <span className="filter-label">Anbieter</span>
      <select
        className="select"
        value={vendorFilter}
        onChange={(e) => setVendorFilter(e.target.value)}
      >
        <option value="Alle">Alle Anbieter</option>
        {VENDORS.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>

      <span className="filter-label">Status</span>
      <select
        className="select"
        value={statusFilter === "in_progress" ? "Alle" : statusFilter}
        onChange={(e) => {
          // Wenn "Alle" ausgewählt wird und statusFilter war "in_progress", behalte "in_progress"
          if (e.target.value === "Alle" && statusFilter === "in_progress") {
            return; // Behalte "in_progress"
          }
          setStatusFilter(e.target.value);
        }}
      >
        <option value="Alle">Alle Status</option>
        {STATUS_OPTIONS.map((s) => (
          <option key={s.key} value={s.key}>
            {s.key}
          </option>
        ))}
      </select>

      <span className="filter-label">Mitarbeiter</span>
      <select
        className="select"
        value={employeeFilter}
        onChange={(e) => setEmployeeFilter(e.target.value)}
      >
        <option value="Alle">Alle Mitarbeiter</option>
        {employees.map((e) => (
          <option key={e} value={e}>
            {e}
          </option>
        ))}
      </select>

      <span className="filter-label">Kundengruppe</span>
      <select
        className="select"
        value={companyFilter}
        onChange={(e) => setCompanyFilter(e.target.value)}
      >
        {uniqueCompanies.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>

      <input
        className="input"
        placeholder="Suchen (Name, Ort, E-Mail, Tel, Kundennr., OrderID, Produkt, Status, Mitarbeiter)"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        style={{ minWidth: "400px", marginLeft: "auto" }}
      />
    </div>
  );
}
