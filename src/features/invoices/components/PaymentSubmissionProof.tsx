import { useEffect, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody } from '@/components/ui/dialog'
import { apiRequest } from '@/services/api-client'
import { invoiceError } from '../invoice-format'

export function PaymentSubmissionProof({
  path,
  filename,
}: {
  path: string
  filename: string
}) {
  const [url, setUrl] = useState<string | null>(null)
  const preview = useMutation({
    mutationFn: () => apiRequest<Blob>(path, { responseType: 'blob' }),
    onSuccess: (blob) => setUrl(URL.createObjectURL(blob)),
  })
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        disabled={preview.isPending}
        onClick={() => preview.mutate()}
      >
        {preview.isPending ? 'Memuat bukti…' : 'Lihat bukti'}
      </Button>
      {preview.error ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {invoiceError(preview.error)}
        </p>
      ) : null}
      {url ? (
        <Dialog
          title="Bukti pembayaran"
          description={filename}
          onDismiss={() => setUrl(null)}
        >
          <DialogBody>
            <img
              className="mx-auto h-auto max-w-full rounded-lg"
              src={url}
              alt="Bukti transfer pembayaran SPP"
            />
          </DialogBody>
        </Dialog>
      ) : null}
    </>
  )
}
