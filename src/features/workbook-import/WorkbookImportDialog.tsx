import { Download } from 'lucide-react'
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogButton,
  DialogFooter,
  DialogForm,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getStoredAuthUser } from '@/lib/auth-session'
import { getStoredSelectedTenantId } from '@/lib/tenant-session'
import { ApiError } from '@/services/api-client'
import {
  getWorkbookImportIssues,
  type WorkbookImportIssue,
  type WorkbookImportMutations,
  type WorkbookImportPreview,
} from './use-workbook-import'

const maxFileSize = 1024 * 1024
const fileType =
  '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

type WorkbookImportDialogProps<Row> = {
  title: string
  description?: string
  recordLabel: string
  saveLabel: string
  templateFileName: string
  recordsPageLabel: string
  mutations: WorkbookImportMutations<Row>
  renderPreview: (
    preview: WorkbookImportPreview<Row>,
    submittedAt: number,
  ) => ReactNode
  userId: string
  tenantId: string
  onClose: () => void
  onImported: (count: number) => void
}

export function WorkbookImportDialog<Row>({
  title,
  recordLabel,
  description = `Unduh template, isi data ${recordLabel}, lalu periksa file sebelum menyimpan.`,
  saveLabel,
  templateFileName,
  recordsPageLabel,
  mutations,
  renderPreview,
  userId,
  tenantId,
  onClose,
  onImported,
}: WorkbookImportDialogProps<Row>) {
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const inputId = useId()
  const actionPending = useRef(false)
  const { download, preview, save } = mutations
  const pending = preview.isPending || save.isPending
  const saveIssues =
    save.error instanceof ApiError
      ? getWorkbookImportIssues(save.error.details)
      : []
  const canSave = Boolean(
    file &&
    preview.data?.validCount &&
    preview.data.invalidCount === 0 &&
    saveIssues.length === 0,
  )
  const uploadError =
    fileError ||
    (preview.error ? getImportError(preview.error, recordLabel) : '')

  useEffect(() => {
    function closeIfScopeChanged() {
      if (!isCurrentScope(userId, tenantId)) onClose()
    }
    window.addEventListener('storage', closeIfScopeChanged)
    window.addEventListener('growdu:session-ended', onClose)
    return () => {
      window.removeEventListener('storage', closeIfScopeChanged)
      window.removeEventListener('growdu:session-ended', onClose)
    }
  }, [onClose, tenantId, userId])

  function updateFile(next: File | null) {
    if (actionPending.current) return
    preview.reset()
    save.reset()
    const error = next ? validateFile(next) : ''
    setFileError(error)
    setFile(error ? null : next)
  }

  function checkFile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (actionPending.current || pending || !file) return
    if (!isCurrentScope(userId, tenantId)) return onClose()
    save.reset()
    actionPending.current = true
    preview.mutate(file, {
      onSettled: () => {
        actionPending.current = false
      },
    })
  }

  function saveProfiles() {
    if (actionPending.current || pending || !file || !canSave) return
    if (!isCurrentScope(userId, tenantId)) return onClose()
    actionPending.current = true
    save.mutate(file, {
      onSettled: () => {
        actionPending.current = false
      },
      onSuccess: ({ importedCount }) => {
        if (isCurrentScope(userId, tenantId)) onImported(importedCount)
        else onClose()
      },
    })
  }

  function downloadTemplate() {
    if (!isCurrentScope(userId, tenantId)) return onClose()
    download.mutate(undefined, {
      onSuccess: (blob) => {
        if (!isCurrentScope(userId, tenantId)) return onClose()
        const url = URL.createObjectURL(blob)
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = templateFileName
        document.body.append(anchor)
        anchor.click()
        anchor.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      },
    })
  }

  return (
    <Dialog
      className="max-w-[1080px]"
      title={title}
      description={description}
      onDismiss={onClose}
      isPending={pending}
      initialFocusSelector="[data-workbook-template]"
    >
      <DialogForm onSubmit={checkFile}>
        <DialogBody>
          <Button
            type="button"
            variant="outline"
            data-workbook-template
            onClick={downloadTemplate}
            disabled={download.isPending}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            {download.isPending ? 'Mengunduh…' : 'Unduh Template Excel'}
          </Button>
          {download.isError ? (
            <p role="alert" className="text-sm text-destructive">
              {getImportError(
                download.error,
                recordLabel,
                'Template belum dapat diunduh. Silakan coba lagi.',
              )}
            </p>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor={inputId}>File Excel</Label>
            <Input
              id={inputId}
              type="file"
              accept={fileType}
              disabled={pending}
              aria-invalid={Boolean(uploadError)}
              aria-describedby={`${inputId}-hint${uploadError ? ` ${inputId}-error` : ''}`}
              onClick={(event) => {
                if (!event.currentTarget.value) return
                event.currentTarget.value = ''
                updateFile(null)
              }}
              onChange={(event) =>
                updateFile(event.currentTarget.files?.item(0) ?? null)
              }
            />
            <p id={`${inputId}-hint`} className="text-sm text-muted-foreground">
              File .xlsx, maksimal 1 MB dan 500 {recordLabel}.
            </p>
            {uploadError ? (
              <p
                id={`${inputId}-error`}
                role="alert"
                className="text-sm text-destructive"
              >
                {uploadError}
              </p>
            ) : null}
          </div>

          {save.isError ? (
            <p role="alert" className="text-sm text-destructive">
              {getImportError(
                save.error,
                recordLabel,
                `Hasil penyimpanan belum dapat dikonfirmasi. Periksa ${recordsPageLabel} sebelum mencoba lagi.`,
              )}
            </p>
          ) : null}
          {saveIssues.length > 0 ? <ImportIssues issues={saveIssues} /> : null}
          {preview.data && saveIssues.length === 0 ? (
            <section aria-label="Hasil pemeriksaan file" className="space-y-3">
              <p role="status" className="sr-only">
                {preview.data.totalCount} baris diperiksa,{' '}
                {preview.data.validCount} valid, {preview.data.invalidCount}{' '}
                perlu diperbaiki.
              </p>
              {preview.data.issues.length > 0 ? (
                <ImportIssues issues={preview.data.issues} />
              ) : null}
              {renderPreview(preview.data, preview.submittedAt)}
            </section>
          ) : null}
        </DialogBody>

        <DialogFooter
          description={
            save.isPending
              ? `Menyimpan profil ${recordLabel}…`
              : preview.isPending
                ? 'Memeriksa file Excel…'
                : undefined
          }
        >
          <DialogButton variant="outline" onClick={onClose} disabled={pending}>
            Tutup
          </DialogButton>
          {canSave ? (
            <DialogButton onClick={saveProfiles} disabled={pending}>
              {saveLabel}
            </DialogButton>
          ) : (
            <DialogButton type="submit" disabled={pending || !file}>
              Periksa File
            </DialogButton>
          )}
        </DialogFooter>
      </DialogForm>
    </Dialog>
  )
}

function ImportIssues({ issues }: { issues: WorkbookImportIssue[] }) {
  return (
    <section
      aria-label="Baris yang perlu diperbaiki"
      className="space-y-2 rounded-md bg-[var(--color-danger-bg)] p-3 text-sm text-[var(--color-danger)]"
    >
      <p className="font-medium">
        Perbaiki baris berikut di Excel, lalu pilih kembali file.
      </p>
      <ul className="list-disc space-y-1 pl-5">
        {issues.map(({ row, column, message }) => (
          <li key={`${row}-${column}-${message}`}>
            <strong>
              Baris {row}
              {column ? ` · ${column}` : ''}
            </strong>{' '}
            {message}
          </li>
        ))}
      </ul>
    </section>
  )
}

function isCurrentScope(userId: string, tenantId: string) {
  const user = getStoredAuthUser()
  return (
    user?.id === userId &&
    (user.role === 'owner'
      ? getStoredSelectedTenantId(userId)
      : user.tenantId) === tenantId
  )
}

function validateFile(file: File) {
  if (!file.size || !/\.xlsx$/i.test(file.name))
    return 'Pilih file Excel dengan format .xlsx.'
  if (file.size > maxFileSize) return 'Ukuran file maksimal 1 MB.'
  return ''
}

function getImportError(
  error: unknown,
  recordLabel: string,
  fallback = 'File belum dapat diperiksa. Silakan coba lagi.',
) {
  if (!(error instanceof ApiError)) return fallback
  if (error.status === 401 || error.status === 403)
    return `Anda tidak memiliki akses impor ${recordLabel} untuk bimbel ini.`
  if (error.status === 413)
    return 'Ukuran file atau isi workbook melampaui batas yang diizinkan.'
  if ([400, 409, 422].includes(error.status)) return error.message
  return fallback
}
