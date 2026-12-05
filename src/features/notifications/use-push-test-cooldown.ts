import { useSyncExternalStore } from 'react'

const changedEvent = 'growdu:push-test-cooldown'
const fallback = new Map<string, number>()

function readDeadline(key: string): number {
  try {
    const value = Number(localStorage.getItem(key))
    if (Number.isSafeInteger(value) && value > 0) return value
  } catch {
    // Keep the current tab usable when browser storage is unavailable.
  }
  return fallback.get(key) ?? 0
}

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener(changedEvent, onChange)
  // Recompute from the deadline after sleep/background throttling as well.
  const timer = window.setInterval(onChange, 1000)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(changedEvent, onChange)
    window.clearInterval(timer)
  }
}

export function usePushTestCooldown(
  userId: string | undefined,
  subscriptionId: string | null | undefined,
) {
  const key =
    userId && subscriptionId
      ? `growdu.push.testRetryAt.${userId}.${subscriptionId}`
      : null
  const seconds = useSyncExternalStore(
    subscribe,
    () =>
      key ? Math.max(0, Math.ceil((readDeadline(key) - Date.now()) / 1000)) : 0,
    () => 0,
  )

  function startCooldown() {
    if (!key) return
    const deadline = Date.now() + 60_000
    try {
      localStorage.setItem(key, String(deadline))
      fallback.delete(key)
    } catch {
      fallback.set(key, deadline)
    }
    window.dispatchEvent(new Event(changedEvent))
  }

  return { seconds, startCooldown }
}
