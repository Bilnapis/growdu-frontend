import { useSyncExternalStore } from 'react'
import { Workbox } from 'workbox-window'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type PwaState = {
  online: boolean
  standalone: boolean
  installable: boolean
  prompting: boolean
  updateReady: boolean
  updating: boolean
  message: string
}

const displayMode = window.matchMedia('(display-mode: standalone)')
function isStandalone() {
  return (
    displayMode.matches ||
    ('standalone' in navigator && navigator.standalone === true)
  )
}

let state: PwaState = {
  online: navigator.onLine,
  standalone: isStandalone(),
  installable: false,
  prompting: false,
  updateReady: false,
  updating: false,
  message: '',
}
const listeners = new Set<() => void>()
let deferredPrompt: InstallPromptEvent | null = null
let worker: Workbox | null = null
let initialized = false
let reloadRequested = false

function publish(patch: Partial<PwaState>) {
  state = { ...state, ...patch }
  listeners.forEach((listener) => listener())
}
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export function usePwa() {
  return useSyncExternalStore(subscribe, () => state)
}

export function initializePwa() {
  if (initialized) return
  initialized = true
  window.addEventListener('beforeinstallprompt', (event) => {
    if (
      !('prompt' in event) ||
      typeof event.prompt !== 'function' ||
      !('userChoice' in event)
    )
      return
    event.preventDefault()
    deferredPrompt = event as InstallPromptEvent
    publish({ installable: true, message: '' })
  })
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    publish({
      installable: false,
      message: 'Instalasi diterima. Buka GrowDu dari layar utama perangkat.',
    })
  })
  displayMode.addEventListener('change', () =>
    publish({ standalone: isStandalone() }),
  )
  window.addEventListener('pageshow', () =>
    publish({ standalone: isStandalone(), online: navigator.onLine }),
  )
  window.addEventListener('online', () => publish({ online: true }))
  window.addEventListener('offline', () => publish({ online: false }))

  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  worker = new Workbox('/sw.js')
  worker.addEventListener('waiting', () => publish({ updateReady: true }))
  worker.addEventListener('controlling', () => {
    // Other tabs keep their current page; only the consenting tab reloads.
    if (reloadRequested) window.location.reload()
  })
  void worker
    .register()
    .then((registration) => {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && navigator.onLine) {
          void registration?.update().catch(() => undefined)
        }
      })
    })
    .catch(() => {
      publish({
        message:
          'Persiapan aplikasi belum berhasil. Muat ulang halaman saat koneksi tersedia.',
      })
    })
}

export async function requestInstall() {
  if (!deferredPrompt || state.prompting) return
  const prompt = deferredPrompt
  deferredPrompt = null
  publish({ prompting: true, installable: false, message: '' })
  try {
    await prompt.prompt()
    const choice = await prompt.userChoice
    publish({
      message:
        choice.outcome === 'accepted'
          ? 'Instalasi diterima. Buka GrowDu dari layar utama perangkat.'
          : 'Instalasi dibatalkan. Anda tetap dapat menggunakan GrowDu di browser.',
    })
  } catch {
    publish({
      message:
        'Dialog instalasi belum dapat dibuka. Gunakan petunjuk pemasangan melalui menu browser.',
    })
  } finally {
    publish({ prompting: false })
  }
}

export async function applyPwaUpdate() {
  if (!worker || !state.updateReady || state.updating || !navigator.onLine)
    return
  publish({ updating: true, message: '' })
  try {
    if (!(await worker.getSW())) throw new Error('Worker unavailable')
    reloadRequested = true
    worker.messageSkipWaiting()
  } catch {
    reloadRequested = false
    publish({
      updating: false,
      message: 'Pembaruan belum berhasil. Coba lagi setelah koneksi tersedia.',
    })
  }
}
