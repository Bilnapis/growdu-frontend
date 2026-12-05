import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'

import { usePwa } from './pwa-store'

export function PwaOfflineNotice() {
  const { online } = usePwa()
  const queryClient = useQueryClient()
  const [checking, setChecking] = useState(false)
  const [message, setMessage] = useState('')
  if (online) return null

  return (
    <aside
      className="border-b border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-3 text-center text-sm text-[var(--color-warning-text)]"
      aria-label="Status koneksi"
    >
      <p role="status">
        Anda sedang offline. Data terbaru dan pengiriman laporan membutuhkan
        internet. {message}
      </p>
      <button
        type="button"
        disabled={checking}
        className="mt-1 rounded px-2 py-1 font-semibold underline focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => {
          if (!navigator.onLine) {
            setMessage('Koneksi belum tersedia. Periksa jaringan perangkat.')
            return
          }
          setChecking(true)
          setMessage('')
          void queryClient.refetchQueries({ type: 'active' }).finally(() => {
            setChecking(false)
            if (!navigator.onLine)
              setMessage('Koneksi belum tersedia. Periksa jaringan perangkat.')
          })
        }}
      >
        {checking ? 'Memeriksa…' : 'Coba Lagi'}
      </button>
    </aside>
  )
}
