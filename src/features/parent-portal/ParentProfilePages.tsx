import type { ReactNode } from 'react'
import { ChevronRight, UsersRound } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import * as yup from 'yup'

import { TutorPageHeader } from '@/components/TutorPageHeader'
import { MobileAccount } from '@/features/account/components/MobileAccount'
import { PushNotificationCard } from '@/features/notifications/PushNotificationCard'
import { PasswordForm } from '@/features/account/components/PasswordForm'
import { useChangePassword } from '@/features/account/hooks/use-change-password'
import type { StudentGender } from '@/features/students/api/students-api'
import {
  studentEducationOptions,
  studentGenderOptions,
} from '@/features/students/data/student-options'
import { getStoredAuthUser } from '@/lib/auth-session'
import { ParentEditForm } from './ParentEditForm'
import { ParentPanel, ParentQueryState } from './ParentShared'
import { parentChildrenPath, parentProfilePath } from './navigation'
import {
  type ParentChildInput,
  type ParentProfileInput,
  useEditableChild,
  useEditableChildren,
  useParentProfile,
  useUpdateParentChild,
  useUpdateParentProfile,
} from './parent-profile-api'

const nameSchema = yup
  .string()
  .trim()
  .required('Nama wajib diisi.')
  .min(2, 'Nama minimal 2 karakter.')
  .max(150, 'Nama maksimal 150 karakter.')
const phoneSchema = yup
  .string()
  .trim()
  .min(6, 'Nomor HP minimal 6 karakter.')
  .max(20, 'Nomor HP maksimal 20 karakter.')
const profileSchema: yup.ObjectSchema<ParentProfileInput> = yup.object({
  name: nameSchema,
  phoneNumber: phoneSchema.required('Nomor HP wajib diisi.'),
  contactEmail: yup
    .string()
    .trim()
    .lowercase()
    .email('Masukkan email yang valid.')
    .max(150, 'Email maksimal 150 karakter.')
    .required('Email kontak wajib diisi.'),
})

const childSchema: yup.ObjectSchema<ParentChildInput> = yup.object({
  name: nameSchema,
  gender: yup
    .mixed<StudentGender>()
    .oneOf(
      studentGenderOptions.map(({ value }) => value),
      'Pilih jenis kelamin.',
    )
    .required('Jenis kelamin wajib diisi.'),
  educationLevel: yup
    .string()
    .trim()
    .max(50, 'Jenjang pendidikan maksimal 50 karakter.')
    .required('Jenjang pendidikan wajib diisi.'),
  school: yup
    .string()
    .trim()
    .max(150, 'Nama sekolah maksimal 150 karakter.')
    .required('Sekolah wajib diisi.'),
  phoneNumber: phoneSchema
    .transform((value: string) => value || null)
    .nullable()
    .defined(),
  address: yup
    .string()
    .trim()
    .max(5000, 'Alamat maksimal 5.000 karakter.')
    .required('Alamat wajib diisi.'),
})

function ParentProfileSection({
  title,
  children,
  backTo = parentProfilePath,
}: {
  title: string
  children: ReactNode
  backTo?: string
}) {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-[390px] bg-background pb-6 text-foreground">
      <TutorPageHeader
        title={title}
        backTo={backTo}
        backLabel={
          backTo === parentProfilePath
            ? 'Kembali ke profil'
            : 'Kembali ke daftar anak'
        }
      />
      <div className="px-4 pt-4">{children}</div>
    </main>
  )
}

export function ParentProfilePage() {
  const user = getStoredAuthUser()
  const name = user?.profileName?.trim() || user?.email || 'Orang tua'

  return (
    <MobileAccount
      name={name}
      roleLabel={`Orang tua ${user?.tenantName?.trim() || 'Bimbel'}`}
      dashboardPath="/parent/dashboard"
      profilePath={parentProfilePath}
      notificationSettings={<PushNotificationCard />}
      secondaryAction={{
        label: 'Ubah Data Anak',
        description: 'Perbarui informasi anak yang terhubung',
        icon: UsersRound,
        to: parentChildrenPath,
      }}
    />
  )
}

export function ParentProfileEditPage() {
  const profile = useParentProfile()
  const mutation = useUpdateParentProfile()
  const data = profile.data

  return (
    <ParentProfileSection title="Ubah Data Diri">
      <ParentQueryState
        pending={profile.isPending}
        error={data ? null : profile.error}
        retry={() => void profile.refetch()}
      >
        {data ? (
          <ParentEditForm
            key={data.id}
            fields={[
              {
                name: 'name',
                label: 'Nama',
                value: data.name,
                autoComplete: 'name',
                maxLength: 150,
              },
              {
                name: 'phoneNumber',
                label: 'Nomor HP',
                value: data.phoneNumber,
                type: 'tel',
                autoComplete: 'tel',
                maxLength: 20,
              },
              {
                name: 'contactEmail',
                label: 'Email Kontak',
                value: data.contactEmail,
                type: 'email',
                autoComplete: 'email',
                maxLength: 150,
              },
            ]}
            schema={profileSchema}
            save={mutation.mutate}
            reset={mutation.reset}
            pending={mutation.isPending}
            error={mutation.error}
            success={mutation.isSuccess}
            successMessage="Data diri berhasil diperbarui."
          />
        ) : null}
      </ParentQueryState>
    </ParentProfileSection>
  )
}

export function ParentPasswordEditPage() {
  const mutation = useChangePassword()

  return (
    <ParentProfileSection title="Ubah Kata Sandi">
      <PasswordForm mutation={mutation} />
    </ParentProfileSection>
  )
}

export function ParentChildrenPage() {
  const children = useEditableChildren()

  return (
    <ParentProfileSection title="Ubah Data Anak">
      <ParentQueryState
        pending={children.isPending}
        error={children.error}
        retry={() => void children.refetch()}
      >
        {children.data?.length ? (
          <ul
            className="divide-y overflow-hidden rounded-[10px] border bg-card"
            aria-label="Pilih anak"
          >
            {children.data.map(({ student }) => (
              <li key={student.id}>
                <Link
                  to={`${parentChildrenPath}/${encodeURIComponent(student.id)}`}
                  className="flex min-h-[66px] items-center justify-between gap-3 px-3.5 py-3 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <span className="min-w-0 break-words text-sm font-semibold">
                    {student.name}
                  </span>
                  <ChevronRight
                    className="h-[18px] w-[18px] shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <ParentPanel title="Belum ada anak aktif yang terhubung">
            <p className="text-sm text-muted-foreground">
              Hubungi admin bimbel untuk memeriksa data anak di akun Anda.
            </p>
          </ParentPanel>
        )}
      </ParentQueryState>
    </ParentProfileSection>
  )
}

export function ParentChildEditPage() {
  const { studentId = '' } = useParams()
  const child = useEditableChild(studentId)
  const mutation = useUpdateParentChild(studentId)
  const student = child.data?.student
  const savedEducationLevel = student?.educationLevel
  const educationOptions =
    savedEducationLevel &&
    !studentEducationOptions.some(({ value }) => value === savedEducationLevel)
      ? [
          ...studentEducationOptions,
          { value: savedEducationLevel, label: savedEducationLevel },
        ]
      : studentEducationOptions

  return (
    <ParentProfileSection title="Ubah Data Anak" backTo={parentChildrenPath}>
      <ParentQueryState
        pending={child.isPending}
        error={student ? null : child.error}
        retry={() => void child.refetch()}
      >
        {student ? (
          <ParentEditForm
            key={student.id}
            fields={[
              {
                name: 'name',
                label: 'Nama Anak',
                value: student.name,
                maxLength: 150,
              },
              {
                name: 'gender',
                label: 'Jenis Kelamin',
                value: student.gender,
                options: studentGenderOptions,
                placeholder: 'Pilih jenis kelamin',
              },
              {
                name: 'educationLevel',
                label: 'Jenjang Pendidikan',
                value: student.educationLevel,
                options: educationOptions,
                placeholder: 'Pilih jenjang',
              },
              {
                name: 'school',
                label: 'Sekolah',
                value: student.school,
                maxLength: 150,
              },
              {
                name: 'phoneNumber',
                label: 'Nomor HP Anak',
                value: student.phoneNumber ?? '',
                type: 'tel',
                maxLength: 20,
                optional: true,
              },
              {
                name: 'address',
                label: 'Alamat',
                value: student.address,
                multiline: true,
                maxLength: 5000,
              },
            ]}
            schema={childSchema}
            save={mutation.mutate}
            reset={mutation.reset}
            pending={mutation.isPending}
            error={mutation.error}
            success={mutation.isSuccess}
            successMessage="Data anak berhasil diperbarui."
          />
        ) : null}
      </ParentQueryState>
    </ParentProfileSection>
  )
}
