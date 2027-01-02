import { useState } from 'react'
import { BookOpen, Pencil, UserRoundX } from 'lucide-react'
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
import type { StudentListItem } from '@/features/students/api/students-api'
import {
  useStudent,
  useStudentManagementAccess,
  useStudentParents,
  useStudentStudyGroups,
  useUpdateStudent,
} from '@/features/students/hooks/use-students'
import { ApiError } from '@/services/api-client'
import { StudentCreateForm } from './StudentCreateForm'
import { StudentInvoiceCard } from '@/features/invoices/components/StudentInvoiceCard'

export function StudentDetail({ id }: { id: string }) {
  const canManageRegistration = Boolean(useStudentManagementAccess())
  const [isEditing, setIsEditing] = useState(false)
  const studentQuery = useStudent(id)
  const parentsQuery = useStudentParents(id)
  const studyGroupsQuery = useStudentStudyGroups(id)
  const updateMutation = useUpdateStudent()
  const student = studentQuery.data
  const primaryParent = parentsQuery.data?.find((parent) => parent.isPrimary)
  const error = studentQuery.error ?? parentsQuery.error
  const errorStatus = error instanceof ApiError ? error.status : null
  const isPending = studentQuery.isPending || parentsQuery.isPending
  const isError = studentQuery.isError || parentsQuery.isError

  const editableStudent: StudentListItem | null = student
    ? { ...student, primaryParent: primaryParent ?? null }
    : null

  function deactivateStudent() {
    if (!student || updateMutation.isPending) return
    updateMutation.mutate({ id: student.id, input: { status: 'inactive' } })
  }

  function retry() {
    void Promise.all([studentQuery.refetch(), parentsQuery.refetch()])
  }

  return (
    <div className="min-w-0 space-y-[18px] text-[var(--color-text)]">
      <div>
        <DetailBackLink to="/students">Kembali ke data siswa</DetailBackLink>
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold leading-snug">Detail Siswa</h1>
          </div>

          {editableStudent && !isError ? (
            <div className="flex flex-wrap gap-2.5">
              {canManageRegistration ? (
                <Button
                  size="sm"
                  aria-haspopup="dialog"
                  onClick={() => setIsEditing(true)}
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  Ubah Data
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="outline"
                className="border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)]"
                disabled={
                  editableStudent.administrativeStatus === 'inactive' ||
                  updateMutation.isPending
                }
                onClick={deactivateStudent}
              >
                <UserRoundX className="h-4 w-4" aria-hidden="true" />
                {updateMutation.isPending
                  ? 'Menonaktifkan...'
                  : editableStudent.administrativeStatus === 'inactive'
                    ? 'Siswa Nonaktif'
                    : 'Nonaktifkan Siswa'}
              </Button>
            </div>
          ) : null}
        </header>
      </div>

      {isPending ? (
        <StudentDetailLoading />
      ) : isError || !student ? (
        <StudentDetailError
          status={errorStatus}
          isFetching={studentQuery.isFetching || parentsQuery.isFetching}
          onRetry={retry}
        />
      ) : (
        <>
          {updateMutation.isError ? (
            <p
              role="alert"
              className="rounded-md border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-3 text-sm text-[var(--color-danger)]"
            >
              Siswa belum dapat dinonaktifkan. Silakan coba lagi.
            </p>
          ) : null}
          {updateMutation.isSuccess ? (
            <p role="status" className="text-sm text-[var(--color-success)]">
              Siswa berhasil dinonaktifkan.
            </p>
          ) : null}

          <ProfileDetailLayout>
            <div className="min-w-0 space-y-4">
              <ProfileSummary
                label="Profil siswa"
                name={student.name}
                status={student.status}
              >
                {student.billingBlocked ? (
                  <p className="text-xs text-[var(--color-danger)]">
                    Nonaktif karena tunggakan SPP melewati jatuh tempo dan
                    tenggang.
                  </p>
                ) : null}
              </ProfileSummary>

              <ProfileDetailSection
                title="Informasi Siswa"
                description="Identitas siswa yang dipakai pada kelompok belajar, invoice, dan laporan."
              >
                <dl className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
                  <ProfileDetailField label="Sekolah" value={student.school} />
                  <ProfileDetailField
                    label="Jenjang"
                    value={student.educationLevel}
                  />
                  <ProfileDetailField
                    label="Nomor HP siswa"
                    value={student.phoneNumber}
                  />
                  <ProfileDetailField
                    label="Jenis kelamin"
                    value={
                      student.gender === 'female' ? 'Perempuan' : 'Laki-laki'
                    }
                  />
                  <div className="sm:col-span-2">
                    <ProfileDetailField
                      label="Alamat siswa"
                      value={student.address}
                    />
                  </div>
                </dl>
              </ProfileDetailSection>

              <ProfileDetailSection
                title="Data Orang Tua"
                description="Dipakai untuk invoice dan pengiriman laporan perkembangan."
              >
                <dl className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
                  <ProfileDetailField
                    label="Nama orang tua"
                    value={primaryParent?.parentName ?? null}
                  />
                  <ProfileDetailField
                    label="Nomor HP orang tua"
                    value={primaryParent?.parentPhoneNumber ?? null}
                  />
                  <div className="sm:col-span-2">
                    <ProfileDetailField
                      label="Email orang tua"
                      value={primaryParent?.parentContactEmail ?? null}
                    />
                  </div>
                </dl>
              </ProfileDetailSection>
            </div>

            <aside
              className="min-w-0 space-y-4"
              aria-label="Kelompok dan invoice siswa"
            >
              <ProfileDetailSection
                title="Kelompok aktif"
                description="Kelompok belajar aktif yang diikuti siswa."
              >
                {studyGroupsQuery.isPending ? (
                  <p role="status" className="text-sm text-muted-foreground">
                    Memuat kelompok belajar…
                  </p>
                ) : studyGroupsQuery.isError ? (
                  <div role="alert" className="space-y-2 text-sm">
                    <p>Kelompok belajar belum dapat dimuat.</p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void studyGroupsQuery.refetch()}
                    >
                      Coba lagi
                    </Button>
                  </div>
                ) : studyGroupsQuery.data.length ? (
                  <ul className="divide-y rounded-md border bg-background px-4">
                    {studyGroupsQuery.data.map((group) => (
                      <li
                        key={group.id}
                        className="flex items-center gap-2.5 py-3 text-sm font-medium"
                      >
                        <BookOpen
                          className="h-4 w-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <span className="min-w-0 break-words">
                          {group.name}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <ProfileDetailEmpty
                    icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
                  >
                    Siswa belum terdaftar di kelompok belajar aktif.
                  </ProfileDetailEmpty>
                )}
              </ProfileDetailSection>

              <StudentInvoiceCard studentId={student.id} />
            </aside>
          </ProfileDetailLayout>
        </>
      )}

      {canManageRegistration && isEditing && editableStudent ? (
        <StudentCreateForm
          student={editableStudent}
          onClose={() => setIsEditing(false)}
        />
      ) : null}
    </div>
  )
}

function StudentDetailLoading() {
  return (
    <ProfileDetailLayout loadingLabel="Memuat detail siswa">
      <div className="space-y-4">
        <div className="h-24 rounded-lg bg-muted" />
        <div className="h-64 rounded-lg bg-muted" />
        <div className="h-48 rounded-lg bg-muted" />
      </div>
      <div className="space-y-4">
        <div className="h-44 rounded-lg bg-muted" />
        <div className="h-56 rounded-lg bg-muted" />
      </div>
    </ProfileDetailLayout>
  )
}

function StudentDetailError({
  status,
  isFetching,
  onRetry,
}: {
  status: number | null
  isFetching: boolean
  onRetry: () => void
}) {
  const isForbidden = status === 401 || status === 403
  const message =
    status === 404
      ? 'Siswa tidak ditemukan.'
      : isForbidden
        ? 'Anda tidak memiliki akses ke data siswa ini.'
        : 'Detail siswa belum dapat dimuat.'

  return (
    <section
      role="alert"
      className="space-y-4 rounded-lg border border-border bg-card p-6"
    >
      <h2 className="font-semibold">{message}</h2>
      <div className="flex flex-wrap gap-3">
        <Button asChild variant="outline">
          <Link to="/students">Kembali ke Data Siswa</Link>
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
