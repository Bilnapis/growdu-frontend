import { useState } from 'react'
import {
  GraduationCap,
  Pencil,
  UserCheck,
  UserRoundX,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { DetailBackLink } from '@/components/ui/detail-back-link'
import {
  ProfileDetailEmpty,
  ProfileDetailField,
  ProfileDetailLayout,
  ProfileDetailSection,
  ProfileSummary,
} from '@/components/ui/profile-detail'
import { TablePagination } from '@/components/ui/table-pagination'
import { ApiError } from '@/services/api-client'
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
      className="min-w-0 space-y-[18px] text-[var(--color-text)]"
      aria-labelledby="parent-detail-title"
    >
      <div>
        <DetailBackLink to="/parents">Kembali ke data orang tua</DetailBackLink>
        <header className="flex flex-wrap items-center justify-between gap-4">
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
                className={
                  parent.status === 'active'
                    ? 'border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)]'
                    : undefined
                }
                onClick={() => setDialog({ kind: 'status', parent })}
              >
                {parent.status === 'active' ? (
                  <>
                    <UserRoundX className="h-4 w-4" aria-hidden="true" />{' '}
                    Nonaktifkan Orang Tua
                  </>
                ) : (
                  <>
                    <UserCheck className="h-4 w-4" aria-hidden="true" />{' '}
                    Aktifkan Orang Tua
                  </>
                )}
              </Button>
            </div>
          ) : null}
        </header>
      </div>

      {parentQuery.isPending ? (
        <ProfileDetailLayout loadingLabel="Memuat detail orang tua">
          <div className="space-y-4">
            <div className="h-24 rounded-lg bg-muted" />
            <div className="h-44 rounded-lg bg-muted" />
          </div>
          <div className="h-52 rounded-lg bg-muted" />
        </ProfileDetailLayout>
      ) : parentQuery.isError || !parent ? (
        <ParentDetailError
          error={parentQuery.error}
          isFetching={parentQuery.isFetching}
          onRetry={() => void parentQuery.refetch()}
        />
      ) : (
        <>
          {notice ? (
            <p role="status" className="text-sm text-[var(--color-success)]">
              {notice}
            </p>
          ) : null}

          <ProfileDetailLayout>
            <div className="min-w-0 space-y-4">
              <ProfileSummary
                label="Profil orang tua"
                name={parent.name}
                status={parent.status}
              />

              <ProfileDetailSection
                title="Informasi Orang Tua"
                description="Identitas dan informasi kontak orang tua."
              >
                <dl className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
                  <ProfileDetailField
                    label="Nomor HP"
                    value={parent.phoneNumber}
                  />
                  <ProfileDetailField
                    label="Email kontak"
                    value={parent.contactEmail}
                  />
                </dl>
              </ProfileDetailSection>
            </div>

            <aside className="min-w-0" aria-label="Relasi siswa">
              <ProfileDetailSection
                title="Siswa Terhubung"
                description="Hubungan keluarga dan izin akses portal untuk setiap siswa."
              >
                {studentsQuery.isPending ? (
                  <p role="status" className="text-sm text-muted-foreground">
                    Memuat siswa terhubung…
                  </p>
                ) : studentsQuery.isError ? (
                  <ParentLoadError
                    error={studentsQuery.error}
                    message="Daftar siswa belum dapat dimuat."
                    onRetry={() => void studentsQuery.refetch()}
                  />
                ) : students.length ? (
                  <>
                    <ul className="divide-y rounded-md border bg-background px-4">
                      {students.map((student) => (
                        <li
                          key={student.id}
                          className="flex items-start gap-2.5 py-3 text-sm"
                        >
                          <GraduationCap
                            className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <div className="min-w-0 space-y-1">
                            <Link
                              to={`/students/${student.id}`}
                              className="break-words font-semibold text-primary-text underline"
                            >
                              {student.name}
                            </Link>
                            <p className="break-words text-xs text-muted-foreground">
                              {student.studentCode} ·{' '}
                              {relationshipLabels[student.relationship]}
                              {student.isPrimary ? ' · Orang tua utama' : ''}
                              {student.status === 'inactive'
                                ? ' · Siswa nonaktif'
                                : ''}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                              Izin akses siswa{' '}
                              <ParentStatusBadge
                                status={student.accessStatus}
                              />
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                    {meta && meta.totalPages > 1 ? (
                      <TablePagination
                        meta={meta}
                        itemLabel="siswa"
                        ariaLabel="Halaman siswa terhubung"
                        onPageChange={setPage}
                      />
                    ) : null}
                  </>
                ) : (
                  <ProfileDetailEmpty
                    icon={<Users className="h-5 w-5" aria-hidden="true" />}
                  >
                    Belum ada siswa terhubung. Tambahkan siswa melalui Ubah
                    Data.
                  </ProfileDetailEmpty>
                )}
              </ProfileDetailSection>
            </aside>
          </ProfileDetailLayout>
        </>
      )}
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

function ParentDetailError({
  error,
  isFetching,
  onRetry,
}: {
  error: unknown
  isFetching: boolean
  onRetry: () => void
}) {
  const status = error instanceof ApiError ? error.status : undefined
  const isForbidden = status === 401 || status === 403
  const message =
    status === 404
      ? 'Data orang tua tidak ditemukan.'
      : isForbidden
        ? 'Anda tidak memiliki izin untuk melihat data ini.'
        : 'Detail orang tua belum dapat dimuat.'

  return (
    <section
      role="alert"
      className="space-y-4 rounded-lg border border-border bg-card p-6"
    >
      <h2 className="font-semibold">{message}</h2>
      <div className="flex flex-wrap gap-3">
        <Button asChild variant="outline">
          <Link to="/parents">Kembali ke Data Orang Tua</Link>
        </Button>
        {status !== 404 && !isForbidden ? (
          <Button onClick={onRetry} disabled={isFetching}>
            {isFetching ? 'Memuat...' : 'Coba lagi'}
          </Button>
        ) : null}
      </div>
    </section>
  )
}
