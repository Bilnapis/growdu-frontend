import { Download } from 'lucide-react'
import { usePdfPreview } from '@/hooks/use-pdf-preview'
import { Button } from './button'

export function PdfPreviewButton({
  load,
  title,
  errorMessage,
}: {
  load: () => Promise<Blob>
  title: string
  errorMessage: (cause: unknown) => string
}) {
  const preview = usePdfPreview({ load, title, errorMessage })
  return (
    <div>
      <Button
        variant="outline"
        size="sm"
        disabled={preview.isPending}
        onClick={preview.open}
      >
        <Download size={15} aria-hidden="true" />
        {preview.isPending ? 'Menyiapkan PDF...' : 'Unduh PDF'}
      </Button>
      {preview.error ? (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {preview.error}
        </p>
      ) : null}
    </div>
  )
}
