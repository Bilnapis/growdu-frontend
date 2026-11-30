import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'

export function usePdfPreview({
  load,
  title,
  errorMessage,
}: {
  load: () => Promise<Blob>
  title: string
  errorMessage: (cause: unknown) => string
}) {
  const [error, setError] = useState<string | null>(null)
  const mutation = useMutation({
    retry: false,
    mutationFn: async (preview: Window) => {
      try {
        const blob = await load()
        if (preview.closed) return
        const url = URL.createObjectURL(
          new Blob([blob], { type: 'application/pdf' }),
        )
        try {
          preview.location.replace(url)
        } catch (cause) {
          URL.revokeObjectURL(url)
          throw cause
        }
        // Retain the PDF for viewing, saving and printing until the tab closes.
        const cleanup = window.setInterval(() => {
          if (preview.closed) {
            window.clearInterval(cleanup)
            URL.revokeObjectURL(url)
          }
        }, 1000)
      } catch (cause) {
        if (!preview.closed) preview.close()
        throw cause
      }
    },
    onError: (cause) => setError(errorMessage(cause)),
  })
  const open = () => {
    if (mutation.isPending) return
    setError(null)
    // Open during the click so browsers do not block an asynchronous popup.
    const preview = window.open('', '_blank')
    if (!preview) {
      setError('Izinkan tab baru di browser untuk melihat preview PDF.')
      return
    }
    preview.opener = null
    preview.document.title = title
    preview.document.body.textContent = 'Menyiapkan PDF...'
    mutation.mutate(preview)
  }
  return { open, error, isPending: mutation.isPending }
}
