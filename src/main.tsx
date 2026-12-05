import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { initializePwa } from '@/features/pwa/pwa-store'

import { App } from '@/app/App'
import '@/styles/tokens.css'
import '@/styles/globals.css'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element tidak ditemukan.')
}

if (import.meta.env.PROD) {
  const loading = document.createElement('p')
  loading.setAttribute('role', 'status')
  loading.className =
    'grid min-h-dvh place-items-center bg-background text-sm text-muted-foreground'
  loading.textContent = 'Memeriksa pembaruan…'
  rootElement.replaceChildren(loading)
}

void initializePwa().then((ready) => {
  if (!ready) return
  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
