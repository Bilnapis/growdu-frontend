import { useState } from 'react'
import { Pencil, UserCheck, UserRoundX, Users } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { DetailBackLink } from '@/components/ui/detail-back-link'
import { TableEmptyState } from '@/components/ui/table-empty-state'
import { TablePagination } from '@/components/ui/table-pagination'
import type { LinkedParentStudent, Parent } from '../api/parents-api'
import { useLinkedParentStudents, useParent } from '../hooks/use-parents'
import { ParentFormDialog, ParentStatusDialog } from './ParentDialogs'
import { ParentLoadError, ParentStatusBadge } from './ParentStates'

const relationshipLabels: Record<LinkedParentStudent['relationship'], string> =
  {
    father: 'Ayah',
    mother: 'Ibu',
    guardian: 'Wali',
  }

export function ParentDetail({
  id,
  created,
}: {
  id: string
  created: boolean
}) {
  const [dialog, setDialog] = useState<{
    kind: 'edit' | 'status'
    parent: Parent
  } | null>(null)
  const [notice, setNotice] = useState(
    created ? 'Profil orang tua berhasil ditambahkan.' : '',
  )
  const [page, setPage] = useState(1)
  const parentQuery = useParent(id)
  const studentsQuery = useLinkedParentStudents(id, { page, limit: 5 })
  const parent = parentQuery.data
  const students = studentsQuery.data?.data ?? []
  const meta = studentsQuery.data?.meta
  function saveProfile(updated: Parent) {
    setNotice(
      dialog?.kind === 'status'
        ? `${updated.name} berhasil ${updated.status === 'active' ? 'diaktifkan' : 'dinonaktifkan'}.`
        : 'Data orang tua berhasil diperbarui.',
    )
    setDialog(null)
  }

  return (
    <div
      className="min-w-0 space-y-[18px]"
      aria-labelledby="parent-detail-title"
    >
      <header>
        <DetailBackLink to="/parents">Kembali ke data orang tua</DetailBackLink>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1
            id="parent-detail-title"
            className="text-2xl font-bold leading-snug"
          >
            Detail Orang Tua
          </h1>
          {parent && !parentQuery.isError ? (
            <div className="flex flex-wrap gap-2.5">
              <Button
                size="sm"
                onClick={() => setDialog({ kind: 'edit', parent })}
              >
                <Pencil className="h-4 w-4" aria-hidden="true" /> Ubah Data
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDialog({ kind: 'status', parent })}
              >
                {parent.status === 'active' ? (
                  <>
                    <UserRoundX className="h-4 w-4" aria-hidden="true" />{' '}
                    Nonaktifkan
                  </>
                ) : (
                  <>
                    <UserCheck className="h-4 w-4" aria-hidden="true" />{' '}
                    Aktifkan
                  </>
                )}
              </Button>
            </div>
          ) : null}
        </div>
      </header>

      {notice ? (
        <p
          role="status"
          className="rounded-md bg-[var(--color-success-bg)] px-3 py-2 text-sm text-[var(--color-success)]"
        >
          {notice}
        </p>
      ) : null}
      {parentQuery.isPending ? (
        <p role="status" className="text-sm text-muted-foreground">
          Memuat profil orang tua…
        </p>
      ) : null}
      {parentQuery.isError ? (
        <ParentLoadError
          error={parentQuery.error}
          message="Profil orang tua belum dapat dimuat."
          onRetry={() => void parentQuery.refetch()}
        />
      ) : null}
      {parent ? (
        <>
          <Card
            className="space-y-4 p-5 shadow-none"
            aria-labelledby="parent-profile-heading"
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <h2 id="parent-profile-heading" className="text-lg font-bold">
                Profil Orang Tua
              </h2>
              <ParentStatusBadge status={parent.status} />
            </div>
            <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <DetailField label="Nama" value={parent.name} />
              <DetailField label="Nomor HP" value={parent.phoneNumber} />
              <DetailField label="Email kontak" value={parent.contactEmail} />
            </dl>
          </Card>

          <Card
            className="p-5 shadow-none"
            aria-labelledby="parent-students-heading"
          >
            <h2 id="parent-students-heading" className="text-lg font-bold">
              Siswa Terhubung
            </h2>
            {studentsQuery.isPending ? (
              <p role="status" className="mt-3 text-sm text-muted-foreground">
                Memuat siswa terhubung…
              </p>
            ) : null}
            {studentsQuery.isError ? (
              <ParentLoadError
                error={studentsQuery.error}
                message="Daftar siswa belum dapat dimuat."
                onRetry={() => void studentsQuery.refetch()}
              />
            ) : null}
            {studentsQuery.isSuccess && students.length === 0 ? (
              <TableEmptyState
                icon={Users}
                title="Belum ada siswa terhubung"
                description="Pilih profil ini dari dialog Tambah atau Ubah Siswa."
              />
            ) : null}
            {students.length > 0 ? (
              <ul className="mt-3 divide-y rounded-md border">
                {students.map((student) => (
                  <li
                    key={student.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/students/${student.id}`}
                        className="break-words font-semibold text-primary-text underline"
                      >
                        {student.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {student.studentCode} ·{' '}
                        {relationshipLabels[student.relationship]}
                        {student.isPrimary ? ' · Orang tua utama' : ''}
                      </p>
                    </div>
                    <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {student.status === 'inactive' ? (
                        <span>Siswa nonaktif</span>
                      ) : null}
                      Izin akses siswa{' '}
                      <ParentStatusBadge status={student.accessStatus} />
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
            {meta && meta.totalPages > 1 && students.length > 0 ? (
              <TablePagination
                meta={meta}
                itemLabel="siswa"
                ariaLabel="Halaman siswa terhubung"
                onPageChange={setPage}
              />
            ) : null}
          </Card>
        </>
      ) : null}
      {dialog?.kind === 'edit' ? (
        <ParentFormDialog
          parent={dialog.parent}
          onClose={() => setDialog(null)}
          onSaved={saveProfile}
        />
      ) : null}
      {dialog?.kind === 'status' ? (
        <ParentStatusDialog
          parent={dialog.parent}
          onClose={() => setDialog(null)}
          onSaved={saveProfile}
        />
      ) : null}
    </div>
  )
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-words text-sm">{value}</dd>
    </div>
  )
}
