// src/components/common/Tooltip.jsx
import React, { useState } from "react";

export function Tooltip({ children, text }) {
  const [show, setShow] = useState(false);
  return (
    <span
      style={{ position: 'relative', display: 'inline-block', cursor: 'pointer' }}
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      {children}
      {show && (
        <div
          style={{
            position: 'absolute',
            bottom: '100%',
            left: '50%',
            transform: 'translateX(-50%)',
            marginBottom: '5px',
            padding: '5px 10px',
            backgroundColor: '#333',
            color: 'white',
            borderRadius: '4px',
            whiteSpace: 'nowrap',
            zIndex: 1000,
            fontSize: '12px',
          }}
        >
          {text}
        </div>
      )}
    </span>
  );
}
