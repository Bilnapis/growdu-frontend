import { useEffect, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { ReceiptText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody } from '@/components/ui/dialog'
import { apiRequest } from '@/services/api-client'
import { invoiceError } from '../invoice-format'

export function PaymentSubmissionProof({
  path,
  filename,
  presentation = 'compact',
  label = 'Lihat bukti',
  fullWidth = false,
}: {
  path: string
  filename: string
  presentation?: 'compact' | 'file'
  label?: string
  fullWidth?: boolean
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
        className={
          fullWidth || presentation === 'file' ? 'w-full min-w-0' : undefined
        }
        title={filename}
        disabled={preview.isPending}
        onClick={() => preview.mutate()}
      >
        {presentation === 'file' ? (
          <>
            <ReceiptText size={14} className="shrink-0" aria-hidden="true" />
            <span className="min-w-0 truncate">{filename}</span>
            <span className="ml-auto shrink-0">
              {preview.isPending ? 'Memuat…' : 'Lihat Bukti'}
            </span>
          </>
        ) : preview.isPending ? (
          'Memuat bukti…'
        ) : (
          label
        )}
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
          className="h-[calc(100dvh-2rem)] [&>div]:flex-1 [&>div]:overflow-hidden [&_header_p]:break-words"
        >
          <DialogBody>
            <img
              className="h-full w-full rounded-lg object-contain"
              src={url}
              alt="Bukti transfer pembayaran SPP"
            />
          </DialogBody>
        </Dialog>
      ) : null}
    </>
  )
}
