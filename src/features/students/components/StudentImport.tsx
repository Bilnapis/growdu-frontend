import { Download } from 'lucide-react'
import { useEffect, useId, useState, type FormEvent } from 'react'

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
import { TablePagination } from '@/components/ui/table-pagination'
import { getStoredAuthUser } from '@/lib/auth-session'
import { getStoredSelectedTenantId } from '@/lib/tenant-session'
import { ApiError } from '@/services/api-client'
import {
  getStudentImportIssues,
  type StudentImportIssue,
  type StudentImportPreview,
} from '../api/student-import-api'
import { useStudentImport } from '../hooks/use-student-import'

const maxFileSize = 1024 * 1024
const previewPageSize = 5
const fileType =
  '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

type StudentImportProps = {
  userId: string
  tenantId: string
  onClose: () => void
  onImported: (count: number) => void
}

export function StudentImport({
  userId,
  tenantId,
  onClose,
  onImported,
}: StudentImportProps) {
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const inputId = useId()
  const { download, preview, save } = useStudentImport(tenantId)
  const pending = preview.isPending || save.isPending
  const saveIssues =
    save.error instanceof ApiError
      ? getStudentImportIssues(save.error.details)
      : []
  const canSave = Boolean(
    file && preview.data?.invalidCount === 0 && saveIssues.length === 0,
  )
  const uploadError =
    fileError || (preview.error ? getImportError(preview.error) : '')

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
    preview.reset()
    save.reset()
    const error = next ? validateFile(next) : ''
    setFileError(error)
    setFile(error ? null : next)
  }

  function checkFile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !file) return
    if (!isCurrentScope(userId, tenantId)) return onClose()
    save.reset()
    preview.mutate(file)
  }

  function saveStudents() {
    if (pending || !file || !canSave) return
    if (!isCurrentScope(userId, tenantId)) return onClose()
    save.mutate(file, {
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
        const url = URL.createObjectURL(blob)
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = 'template-siswa.xlsx'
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
      title="Impor Siswa dari Excel"
      description="Unduh template, isi data siswa, lalu periksa file sebelum menyimpan."
      onDismiss={onClose}
      isPending={pending}
      initialFocusSelector="[data-student-template]"
    >
      <DialogForm onSubmit={checkFile}>
        <DialogBody>
          <Button
            type="button"
            variant="outline"
            data-student-template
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
              onChange={(event) =>
                updateFile(event.currentTarget.files?.item(0) ?? null)
              }
            />
            <p id={`${inputId}-hint`} className="text-sm text-muted-foreground">
              File .xlsx, maksimal 1 MB dan 500 siswa.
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
                'Hasil penyimpanan belum dapat dikonfirmasi. Periksa Data Siswa sebelum mencoba lagi.',
              )}
            </p>
          ) : null}
          {saveIssues.length > 0 ? <ImportIssues issues={saveIssues} /> : null}
          {preview.data && saveIssues.length === 0 ? (
            <ImportPreview key={preview.submittedAt} preview={preview.data} />
          ) : null}
        </DialogBody>

        <DialogFooter
          description={
            save.isPending
              ? 'Menyimpan profil siswa…'
              : preview.isPending
                ? 'Memeriksa file Excel…'
                : undefined
          }
        >
          <DialogButton variant="outline" onClick={onClose} disabled={pending}>
            Tutup
          </DialogButton>
          {canSave ? (
            <DialogButton onClick={saveStudents} disabled={pending}>
              Simpan Siswa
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

function ImportPreview({ preview }: { preview: StudentImportPreview }) {
  const headingId = useId()
  const [page, setPage] = useState(1)
  const rows = preview.rows ?? preview.sample
  const totalPages = Math.ceil(rows.length / previewPageSize)
  const firstIndex = (page - 1) * previewPageSize
  const pageRows = rows
    .slice(firstIndex, firstIndex + previewPageSize)
    .map((student) => ({
      ...student,
      genderLabel: student.gender === 'female' ? 'Perempuan' : 'Laki-laki',
      statusLabel: student.status === 'active' ? 'Aktif' : 'Nonaktif',
    }))
  return (
    <section aria-label="Hasil pemeriksaan file" className="space-y-3">
      {preview.issues.length > 0 ? (
        <ImportIssues issues={preview.issues} />
      ) : null}
      {pageRows.length > 0 ? (
        <div className="overflow-hidden rounded-md border border-border text-sm">
          <h3 id={headingId} className="bg-muted px-3 py-2 font-semibold">
            Pratinjau baris data | {preview.totalCount} baris diperiksa ·{' '}
            {preview.validCount} valid · {preview.invalidCount} perlu diperbaiki
          </h3>
          <ul
            aria-labelledby={headingId}
            className="divide-y divide-border sm:hidden"
          >
            {pageRows.map((student) => (
              <li
                key={student.row}
                className="space-y-1 px-3 py-2 [overflow-wrap:anywhere]"
              >
                <p className="text-xs text-muted-foreground">
                  Baris {student.row}
                </p>
                <p className="font-semibold">{student.name}</p>
                <p>
                  {student.school} · {student.educationLevel}
                </p>
                <p className="text-muted-foreground">
                  {student.genderLabel} · {student.statusLabel}
                </p>
                <dl className="pt-1">
                  <dt className="text-xs text-muted-foreground">Alamat</dt>
                  <dd className="whitespace-pre-line">
                    {student.address ?? '—'}
                  </dd>
                  <dt className="mt-1 text-xs text-muted-foreground">
                    Nomor HP
                  </dt>
                  <dd>{student.phoneNumber ?? '—'}</dd>
                </dl>
              </li>
            ))}
          </ul>
          <div
            className="hidden overflow-x-auto sm:block"
            role="region"
            aria-labelledby={headingId}
            tabIndex={0}
          >
            <table
              aria-labelledby={headingId}
              className="w-full min-w-[980px] table-fixed text-left"
            >
              <colgroup>
                <col className="w-[60px]" />
                <col className="w-[184px]" />
                <col className="w-[118px]" />
                <col />
                <col className="w-[114px]" />
                <col className="w-[200px]" />
                <col className="w-[128px]" />
                <col className="w-[82px]" />
              </colgroup>
              <thead>
                <tr className="border-b border-border">
                  {[
                    'Baris',
                    'Nama',
                    'Jenis Kelamin',
                    'Sekolah',
                    'Kelas',
                    'Alamat',
                    'Nomor HP',
                    'Status',
                  ].map((label) => (
                    <th
                      key={label}
                      scope="col"
                      className="whitespace-nowrap px-3 py-2"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((student) => (
                  <tr
                    key={student.row}
                    className="border-b border-border last:border-0"
                  >
                    <td className="px-3 py-2">{student.row}</td>
                    <td className="px-3 py-2 [overflow-wrap:anywhere]">
                      {student.name}
                    </td>
                    <td className="px-3 py-2">{student.genderLabel}</td>
                    <td className="px-3 py-2 [overflow-wrap:anywhere]">
                      {student.school}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      {student.educationLevel}
                    </td>
                    <td className="whitespace-pre-line px-3 py-2 [overflow-wrap:anywhere]">
                      {student.address ?? '—'}
                    </td>
                    <td className="px-3 py-2 [overflow-wrap:anywhere]">
                      {student.phoneNumber ?? '—'}
                    </td>
                    <td className="px-3 py-2">{student.statusLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 ? (
            <div className="border-t border-border">
              <TablePagination
                meta={{
                  page,
                  limit: previewPageSize,
                  total: rows.length,
                  totalPages,
                }}
                itemLabel="baris valid"
                ariaLabel="Halaman pratinjau siswa"
                buttonSize="lg"
                onPageChange={setPage}
              />
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

function ImportIssues({ issues }: { issues: StudentImportIssue[] }) {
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
  fallback = 'File belum dapat diperiksa. Silakan coba lagi.',
) {
  if (!(error instanceof ApiError)) return fallback
  if (error.status === 403)
    return 'Anda tidak memiliki akses impor siswa untuk bimbel ini.'
  if (error.status === 413)
    return 'Ukuran file atau isi workbook melampaui batas yang diizinkan.'
  if ([400, 409, 422].includes(error.status)) return error.message
  return fallback
}
