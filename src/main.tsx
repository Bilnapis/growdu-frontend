import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { initializePwa } from '@/features/pwa/pwa-store'

import { App } from '@/app/App'
import '@/styles/tokens.css'
import '@/styles/globals.css'

initializePwa()

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element tidak ditemukan.')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
