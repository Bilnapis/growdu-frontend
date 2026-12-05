function waitForState(
  worker: ServiceWorker,
  states: readonly ServiceWorkerState[],
  signal: AbortSignal,
): Promise<ServiceWorkerState | null> {
  if (signal.aborted) return Promise.resolve(null)
  if (states.includes(worker.state)) return Promise.resolve(worker.state)
  return new Promise((resolve) => {
    function finish(state: ServiceWorkerState | null) {
      worker.removeEventListener('statechange', changed)
      signal.removeEventListener('abort', cancelled)
      resolve(state)
    }
    function changed() {
      if (states.includes(worker.state)) finish(worker.state)
    }
    function cancelled() {
      finish(null)
    }
    worker.addEventListener('statechange', changed)
    signal.addEventListener('abort', cancelled, { once: true })
  })
}

/** Only called while the startup screen is displayed, before any forms mount. */
export async function updatePwaOnStartup(
  registration: ServiceWorkerRegistration,
  signal: AbortSignal,
): Promise<boolean> {
  if (!registration.waiting) await registration.update()
  if (signal.aborted) return false
  const next = registration.waiting ?? registration.installing
  if (!next) return false
  const installed = await waitForState(
    next,
    ['installed', 'activated', 'redundant'],
    signal,
  )
  if (!installed || signal.aborted || next.state === 'redundant') return false
  if (next.state === 'activated') return true
  return activatePwaUpdate(next, signal)
}

export async function activatePwaUpdate(
  worker: ServiceWorker,
  signal: AbortSignal,
): Promise<boolean> {
  if (signal.aborted) return false
  if (worker.state === 'activated') return true
  // Subscribe before messaging so a fast activation cannot be missed.
  const activated = waitForState(worker, ['activated', 'redundant'], signal)
  worker.postMessage({ type: 'SKIP_WAITING' })
  return (await activated) === 'activated' && !signal.aborted
}
