import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles/tokens.css'
import { DashboardApp } from './DashboardApp'

const rootElement = document.getElementById('tab-cadence-dashboard-root')

if (!rootElement) {
  throw new Error('Could not find #tab-cadence-dashboard-root mount element.')
}

createRoot(rootElement).render(
  <StrictMode>
    <DashboardApp />
  </StrictMode>,
)
