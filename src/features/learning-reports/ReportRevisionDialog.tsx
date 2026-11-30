import { useState } from 'react'
import {
  Dialog,
  DialogBody,
  DialogButton,
  DialogFooter,
  DialogForm,
} from '@/components/ui/dialog'
import { reviseReport, type ReportContribution } from './api'
import { useReportMutation } from './hooks'
import { ReportError } from './ReportShared'

export function ReportRevisionDialog({
  contribution,
  onClose,
}: {
  contribution: ReportContribution
  onClose: () => void
}) {
  const [reason, setReason] = useState('')
  const mutation = useReportMutation(reviseReport)
  return (
    <Dialog
      title="Buka Revisi Laporan"
      description="Versi terbit tetap tersedia sampai revisi baru diterbitkan."
      size="small"
      isPending={mutation.isPending}
      onDismiss={onClose}
    >
      <DialogForm
        onSubmit={(event) => {
          event.preventDefault()
          if (contribution.id)
            mutation.mutate(
              {
                id: contribution.id,
                version: contribution.version,
                reason: reason.trim(),
              },
              { onSuccess: onClose },
            )
        }}
      >
        <DialogBody>
          <p className="mb-4 text-sm font-semibold">{contribution.tutorName}</p>
          <div className="lr-field">
            <label htmlFor="report-revision-reason">Alasan revisi</label>
            <textarea
              id="report-revision-reason"
              required
              minLength={3}
              maxLength={1000}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              disabled={mutation.isPending}
            />
          </div>
          {mutation.isError ? <ReportError error={mutation.error} /> : null}
        </DialogBody>
        <DialogFooter>
          <DialogButton
            variant="outline"
            disabled={mutation.isPending}
            onClick={onClose}
          >
            Batal
          </DialogButton>
          <DialogButton
            type="submit"
            disabled={mutation.isPending || reason.trim().length < 3}
          >
            {mutation.isPending ? 'Membuka revisi...' : 'Buka revisi'}
          </DialogButton>
        </DialogFooter>
      </DialogForm>
    </Dialog>
  )
}
