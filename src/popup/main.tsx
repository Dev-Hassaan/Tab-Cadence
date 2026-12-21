import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles/tokens.css'
import { Popup } from './Popup'

const rootElement = document.getElementById('tab-cadence-root')

if (!rootElement) {
  throw new Error('Could not find #tab-cadence-root mount element.')
}

createRoot(rootElement).render(
  <StrictMode>
    <Popup />
  </StrictMode>,
)
