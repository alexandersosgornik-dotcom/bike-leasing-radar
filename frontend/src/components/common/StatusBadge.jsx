// src/components/common/StatusBadge.jsx
import React from "react";
import { getStatusStyle } from "../../utils/helpers";

export function StatusBadge({ value }) {
  const s = getStatusStyle(value);
  return (
    <span className="badge" style={{ background: s.bg, color: s.fg }}>
      {s.key}
    </span>
  );
}
