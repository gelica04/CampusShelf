
import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import OfflineBanner from './OfflineBanner.jsx'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <OfflineBanner />
    <App />
  </React.StrictMode>
)
