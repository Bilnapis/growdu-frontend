import { useRef, useState, type FormEvent } from 'react'

import {
  Dialog,
  DialogBody,
  DialogButton,
  DialogFooter,
  DialogForm,
} from '@/components/ui/dialog'
import { ApiError } from '@/services/api-client'

type DeleteRecordDialogProps = {
  title: string
  description: string
  returnFocusSelector?: string
  onConfirm: () => Promise<void>
  onDismiss: () => void
  onDeleted: () => void
}

export function DeleteRecordDialog({
  title,
  description,
  returnFocusSelector,
  onConfirm,
  onDismiss,
  onDeleted,
}: DeleteRecordDialogProps) {
  const submitting = useRef(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return

    submitting.current = true
    setPending(true)
    setError('')
    try {
      await onConfirm()
    } catch (reason: unknown) {
      setError(deleteErrorMessage(reason))
      return
    } finally {
      submitting.current = false
      setPending(false)
    }
    onDeleted()
  }

  return (
    <Dialog
      className="break-words"
      title={title}
      description={description}
      size="small"
      isPending={pending}
      onDismiss={onDismiss}
      initialFocusSelector="[data-cancel-delete]"
      returnFocusSelector={returnFocusSelector}
    >
      <DialogForm onSubmit={(event) => void submit(event)}>
        {error ? (
          <DialogBody>
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          </DialogBody>
        ) : null}
        <DialogFooter>
          <DialogButton
            data-cancel-delete
            variant="outline"
            disabled={pending}
            onClick={onDismiss}
          >
            Batal
          </DialogButton>
          <DialogButton type="submit" variant="destructive" disabled={pending}>
            {pending ? 'Menghapus...' : 'Hapus'}
          </DialogButton>
        </DialogFooter>
      </DialogForm>
    </Dialog>
  )
}

function deleteErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) {
      return 'Anda tidak memiliki izin untuk menghapus data ini.'
    }
    if (error.status === 404) return 'Data sudah tidak tersedia.'
  }
  return 'Data gagal dihapus. Silakan coba lagi.'
}
