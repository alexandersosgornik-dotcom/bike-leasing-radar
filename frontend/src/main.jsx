import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

// Leere Cache beim Laden der Seite
if ('caches' in window) {
  caches.keys().then((names) => {
    names.forEach((name) => {
      caches.delete(name);
    });
  });
}

const root = createRoot(document.getElementById('root'))
root.render(<App />)
