import { useSyncExternalStore } from 'react'
import { Workbox } from 'workbox-window'
import { activatePwaUpdate, updatePwaOnStartup } from './pwa-startup'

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
let startupOpen = false
let reloadStarted = false
let activatedUpdateNeedsReload = false

function reloadCurrentPage() {
  if (reloadStarted) return
  reloadStarted = true
  window.location.reload()
}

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

export async function initializePwa(): Promise<boolean> {
  if (initialized) return !reloadStarted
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

  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return true
  const initialController = navigator.serviceWorker.controller
  startupOpen = navigator.onLine
  worker = new Workbox('/sw.js', { updateViaCache: 'none' })
  worker.addEventListener('waiting', (event) => {
    if (event.sw?.state === 'installed') publish({ updateReady: true })
  })
  worker.addEventListener('controlling', () => {
    if (
      !initialController ||
      navigator.serviceWorker.controller === initialController
    )
      return
    activatedUpdateNeedsReload = true
    publish({ updateReady: true })
    // An update in another tab must not reload a page with unsaved work.
    if (startupOpen || reloadRequested) reloadCurrentPage()
  })
  const startup = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const registrationTask = worker
    .register({ immediate: true })
    .then(async (registration) => {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && navigator.onLine) {
          void registration?.update().catch(() => undefined)
        }
      })
      if (!registration || !startupOpen || startup.signal.aborted) return
      // A fresh installation already loaded the current page from the network.
      if (!initialController && !registration.waiting) return
      if (await updatePwaOnStartup(registration, startup.signal)) {
        if (startupOpen && !startup.signal.aborted) reloadCurrentPage()
      }
    })
    .catch(() => {
      publish({
        message:
          'Persiapan aplikasi belum berhasil. Muat ulang halaman saat koneksi tersedia.',
      })
    })
  if (!navigator.onLine) {
    startup.abort()
    return true
  }
  try {
    await Promise.race([
      registrationTask,
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, 5000)
      }),
    ])
  } finally {
    startupOpen = false
    startup.abort()
    if (timer) clearTimeout(timer)
  }
  return !reloadStarted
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
    if (activatedUpdateNeedsReload) {
      reloadCurrentPage()
      return
    }
    const registration = await navigator.serviceWorker.getRegistration('/')
    if (!registration?.waiting) throw new Error('Update unavailable')
    reloadRequested = true
    const activated = await activatePwaUpdate(
      registration.waiting,
      AbortSignal.timeout(10_000),
    )
    if (!activated) throw new Error('Activation timed out')
    reloadCurrentPage()
  } catch {
    reloadRequested = false
    publish({
      updating: false,
      message: 'Pembaruan belum berhasil. Coba lagi setelah koneksi tersedia.',
    })
  }
}
