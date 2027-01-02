import { type FormEvent, type ReactNode, useMemo, useState } from 'react'
import * as yup from 'yup'

import { Input } from '@/components/ui/input'
import {
  formatIndonesianPhoneNumber,
  toIndonesianPhoneDigits,
} from '@/lib/indonesian-phone'
import { Select } from '@/components/ui/select'
import { FormSection } from '@/components/ui/form-section'
import { Label } from '@/components/ui/label'
import type {
  StudentListItem,
  StudentRegistrationInput,
  StudentRegistrationUpdateInput,
} from '@/features/students/api/students-api'
import {
  studentEducationOptions,
  studentGenderOptions,
} from '@/features/students/data/student-options'
import {
  useInitialStudyGroups,
  useCreateStudentRegistration,
  useUpdateStudentRegistration,
} from '@/features/students/hooks/use-students'
import {
  getYupFieldErrors,
  getYupValidationMessage,
  type FormFieldErrors,
} from '@/lib/yup-validation'
import { ApiError } from '@/services/api-client'
import { getStoredAuthUser } from '@/lib/auth-session'
import { useBillingProfile } from '@/features/invoices/hooks/use-invoices'
import {
  Dialog,
  DialogBody,
  DialogButton,
  DialogFooter,
  DialogForm,
} from '@/components/ui/dialog'
import { StudentParentSelect, type ParentOption } from './StudentParentSelect'

type StudentRegistrationForm = {
  studyGroupId: string
  monthlyFee: string
  editing: boolean
  name: string
  phoneNumber: string
  school: string
  educationLevel: string
  gender: '' | 'male' | 'female'
  address: string
  status: 'active' | 'inactive'
  parentId: string
}

type StudentFormFields = Omit<StudentRegistrationForm, 'parentId'>

function getInitialForm(
  student?: StudentListItem,
  monthlyFee: number | null = null,
): StudentFormFields {
  return {
    studyGroupId: '',
    monthlyFee: monthlyFee === null ? '' : String(monthlyFee),
    editing: Boolean(student),
    name: student?.name ?? '',
    phoneNumber: toIndonesianPhoneDigits(student?.phoneNumber),
    school: student?.school ?? '',
    educationLevel: student?.educationLevel ?? '',
    gender: student?.gender ?? '',
    address: student?.address ?? '',
    status: student?.administrativeStatus ?? student?.status ?? 'active',
  }
}

const registrationSchema: yup.ObjectSchema<StudentRegistrationForm> = yup
  .object({
    studyGroupId: yup
      .string()
      .defined()
      .when('status', {
        is: 'inactive',
        then: (schema) =>
          schema.oneOf([''], 'Aktifkan siswa sebelum memilih kelompok awal.'),
      }),
    monthlyFee: yup
      .string()
      .trim()
      .defined()
      .test(
        'monthly-fee',
        'Tarif SPP harus berupa rupiah bulat antara Rp1 dan Rp1.000.000.000.',
        (value) =>
          !value ||
          (/^\d+$/.test(value) &&
            Number(value) >= 1 &&
            Number(value) <= 1_000_000_000),
      ),
    editing: yup.boolean().defined(),
    name: yup
      .string()
      .trim()
      .min(2, 'Nama siswa wajib diisi.')
      .required('Nama siswa wajib diisi.'),
    phoneNumber: yup
      .string()
      .trim()
      .test('optional-phone', 'Nomor HP siswa minimal 6 angka.', (value) =>
        value ? value.length >= 6 : true,
      )
      .defined(),
    school: yup.string().trim().required('Sekolah wajib diisi.'),
    educationLevel: yup.string().trim().required('Jenjang wajib dipilih.'),
    gender: yup
      .mixed<'male' | 'female' | ''>()
      .oneOf(['male', 'female'], 'Jenis kelamin wajib dipilih.')
      .required('Jenis kelamin wajib dipilih.'),
    address: yup.string().trim().required('Alamat siswa wajib diisi.'),
    status: yup
      .mixed<'active' | 'inactive'>()
      .oneOf(['active', 'inactive'])
      .required(),
    parentId: yup
      .string()
      .defined()
      .when('editing', {
        is: false,
        then: (schema) => schema.required('Pilih data orang tua.'),
      }),
  })
  .required()

export function StudentCreateForm({
  student,
  onClose,
  headerActions,
  canSelectInitialGroup = false,
}: {
  student?: StudentListItem
  onClose: () => void
  headerActions?: ReactNode
  canSelectInitialGroup?: boolean
}) {
  const canEditBilling = getStoredAuthUser()?.role === 'owner'
  const billingQuery = useBillingProfile(
    student?.id ?? '',
    Boolean(student) && canEditBilling,
  )
  if (student && canEditBilling && !billingQuery.data) {
    return (
      <Dialog title="Ubah Data Siswa" onDismiss={onClose}>
        <DialogBody>
          {billingQuery.isError ? (
            <div role="alert" className="space-y-3">
              <p className="text-sm">
                Data SPP siswa belum dapat dimuat. Muat ulang agar tarif yang
                tersimpan tetap terjaga.
              </p>
              <DialogButton
                variant="outline"
                onClick={() => void billingQuery.refetch()}
              >
                Muat ulang SPP
              </DialogButton>
            </div>
          ) : (
            <p role="status" className="text-sm text-muted-foreground">
              Memuat data SPP siswa...
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <DialogButton variant="outline" onClick={onClose}>
            Batal
          </DialogButton>
        </DialogFooter>
      </Dialog>
    )
  }
  return (
    <StudentRegistrationDialog
      student={student}
      onClose={onClose}
      canEditBilling={canEditBilling}
      canSelectInitialGroup={canSelectInitialGroup}
      initialMonthlyFee={billingQuery.data?.monthlyFee ?? null}
      headerActions={headerActions}
    />
  )
}

function StudentRegistrationDialog({
  student,
  onClose,
  canEditBilling,
  canSelectInitialGroup,
  initialMonthlyFee,
  headerActions,
}: {
  student?: StudentListItem
  onClose: () => void
  canEditBilling: boolean
  canSelectInitialGroup: boolean
  initialMonthlyFee: number | null
  headerActions?: ReactNode
}) {
  const isEditing = Boolean(student)
  const [form, setForm] = useState(() =>
    getInitialForm(student, initialMonthlyFee),
  )
  const [submitted, setSubmitted] = useState(false)
  const originalParent = student?.primaryParent
    ? {
        id: student.primaryParent.parentId,
        name: student.primaryParent.parentName,
        contactEmail: student.primaryParent.parentContactEmail,
      }
    : null
  const [selectedParent, setSelectedParent] = useState<ParentOption | null>(
    originalParent,
  )
  const [formError, setFormError] = useState<string | null>(null)
  const createMutation = useCreateStudentRegistration()
  const updateMutation = useUpdateStudentRegistration()
  const isPending = createMutation.isPending || updateMutation.isPending
  const showInitialGroup = !isEditing && canSelectInitialGroup
  const studyGroupId = showInitialGroup ? form.studyGroupId : ''
  const groupsQuery = useInitialStudyGroups(showInitialGroup)

  const validation = useMemo<{
    errors: FormFieldErrors<keyof StudentRegistrationForm>
    issues: string[]
  }>(() => {
    try {
      registrationSchema.validateSync(
        { ...form, studyGroupId, parentId: selectedParent?.id ?? '' },
        { abortEarly: false },
      )
      return { errors: {}, issues: [] }
    } catch (error) {
      return {
        errors: getYupFieldErrors<keyof StudentRegistrationForm>(error),
        issues: error instanceof yup.ValidationError ? error.errors : [],
      }
    }
  }, [form, selectedParent, studyGroupId])

  function updateField<K extends keyof StudentFormFields>(
    field: K,
    value: StudentFormFields[K],
  ) {
    setForm((current) => ({ ...current, [field]: value }))
    if (formError) setFormError(null)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isPending) return
    setSubmitted(true)
    setFormError(null)

    let value: StudentRegistrationForm
    try {
      value = registrationSchema.validateSync(
        { ...form, studyGroupId, parentId: selectedParent?.id ?? '' },
        { abortEarly: false },
      )
    } catch (error) {
      setFormError(
        getYupValidationMessage(error, 'Periksa kembali data siswa.'),
      )
      return
    }

    if (value.gender === '') {
      setFormError('Jenis kelamin wajib dipilih.')
      return
    }

    const base = {
      name: value.name,
      gender: value.gender,
      educationLevel: value.educationLevel,
      school: value.school,
      address: value.address,
      status: value.status,
      ...(canEditBilling
        ? { monthlyFee: value.monthlyFee ? Number(value.monthlyFee) : null }
        : {}),
    }
    const phoneNumber = value.phoneNumber
      ? formatIndonesianPhoneNumber(toIndonesianPhoneDigits(value.phoneNumber))
      : null

    if (student) {
      const updateInput: StudentRegistrationUpdateInput = {
        ...base,
        phoneNumber,
        ...(value.parentId && value.parentId !== originalParent?.id
          ? { parentId: value.parentId }
          : {}),
      }
      updateMutation.mutate(
        { id: student.id, input: updateInput },
        {
          onSuccess: onClose,
          onError: (error: unknown) =>
            setFormError(getMutationError(error, true)),
        },
      )
      return
    }

    const input: StudentRegistrationInput = {
      ...base,
      ...(value.studyGroupId ? { studyGroupId: value.studyGroupId } : {}),
      ...(phoneNumber ? { phoneNumber } : {}),
      relationship: 'guardian',
      parentSource: 'existing',
      parentId: value.parentId,
    }

    createMutation.mutate(input, {
      onSuccess: onClose,
      onError: (error: unknown) => setFormError(getMutationError(error, false)),
    })
  }

  const visibleErrors = submitted ? validation.errors : {}
  const issueCount = submitted ? validation.issues.length : 0

  return (
    <Dialog
      title={isEditing ? 'Ubah Data Siswa' : 'Tambah Siswa'}
      isPending={isPending}
      onDismiss={onClose}
      headerActions={
        headerActions ? (
          <fieldset disabled={isPending} className="shrink-0">
            {headerActions}
          </fieldset>
        ) : undefined
      }
    >
      <DialogForm onSubmit={handleSubmit} noValidate>
        <DialogBody>
          <fieldset disabled={isPending} className="space-y-3">
            <FormSection
              title="Data Siswa"
              description="Identitas dasar yang dipakai pada kelompok belajar, invoice, dan laporan."
            >
              <div className="grid gap-3.5 md:grid-cols-2">
                <FormField
                  id="student-name"
                  label="Nama siswa"
                  placeholder="Masukkan nama siswa"
                  required
                  value={form.name}
                  error={visibleErrors.name}
                  onChange={(value) => updateField('name', value)}
                />
                <FormField
                  id="student-phone"
                  label="Nomor HP siswa"
                  value={form.phoneNumber}
                  error={visibleErrors.phoneNumber}
                  placeholder="Opsional"
                  type="tel"
                  isPhone
                  onChange={(value) => updateField('phoneNumber', value)}
                />
                <FormField
                  id="student-school"
                  label="Sekolah"
                  required
                  value={form.school}
                  error={visibleErrors.school}
                  placeholder="Masukkan nama sekolah"
                  onChange={(value) => updateField('school', value)}
                />
                <SelectField
                  id="student-level"
                  label="Jenjang"
                  required
                  value={form.educationLevel}
                  error={visibleErrors.educationLevel}
                  onChange={(value) => updateField('educationLevel', value)}
                  options={studentEducationOptions}
                  placeholder="Pilih jenjang"
                />
                <SelectField
                  id="student-gender"
                  label="Jenis kelamin"
                  required
                  value={form.gender}
                  error={visibleErrors.gender}
                  onChange={(value) => {
                    if (
                      value === '' ||
                      value === 'male' ||
                      value === 'female'
                    ) {
                      updateField('gender', value)
                    }
                  }}
                  options={studentGenderOptions}
                  placeholder="Pilih jenis kelamin"
                />
                <SelectField
                  id="student-status"
                  label="Status siswa"
                  required
                  value={form.status}
                  onChange={(value) => {
                    if (value === 'active' || value === 'inactive') {
                      updateField('status', value)
                    }
                  }}
                  options={[
                    { value: 'active', label: 'Aktif' },
                    { value: 'inactive', label: 'Nonaktif' },
                  ]}
                />
                <div className="md:col-span-2">
                  <FormField
                    id="student-address"
                    label="Alamat siswa"
                    required
                    value={form.address}
                    error={visibleErrors.address}
                    placeholder="Masukkan alamat lengkap siswa"
                    onChange={(value) => updateField('address', value)}
                  />
                </div>
              </div>
            </FormSection>

            {canEditBilling ? (
              <FormSection
                title="Data SPP Bulanan"
                description="Atur tarif SPP bulanan siswa untuk pembuatan invoice.  Tarif baru mulai ditagih otomatis bulan berikutnya
                    dan perubahan tarif tidak mengubah invoice yang sudah terbit."
              >
                <FormField
                  id="student-monthly-fee-input"
                  label="Tarif SPP bulanan"
                  leadingText="Rp"
                  isCurrency
                  value={form.monthlyFee}
                  placeholder="100.000"
                  error={visibleErrors.monthlyFee}
                  onChange={(value) => updateField('monthlyFee', value)}
                />
              </FormSection>
            ) : null}

            <FormSection
              title="Data Orang Tua"
              description="Pilih orang tua dari daftar orang tua."
            >
              <StudentParentSelect
                selected={selectedParent}
                original={originalParent}
                required={!isEditing}
                disabled={isPending}
                error={visibleErrors.parentId}
                onSelect={(parent) => {
                  setSelectedParent(parent)
                  setFormError(null)
                }}
              />
            </FormSection>

            {showInitialGroup ? (
              <FormSection
                title="Kelompok Awal"
                description="Pilih kelompok yang sudah dibuat. Siswa juga bisa disimpan tanpa kelompok."
              >
                <SelectField
                  id="student-group"
                  label="Kelompok aktif"
                  value={form.studyGroupId}
                  error={visibleErrors.studyGroupId}
                  disabled={groupsQuery.isPending || groupsQuery.isError}
                  onChange={(value) => updateField('studyGroupId', value)}
                  options={(groupsQuery.data ?? []).map((group) => ({
                    value: group.id,
                    label: group.name,
                  }))}
                  placeholder={
                    groupsQuery.isPending
                      ? 'Memuat kelompok...'
                      : 'Tanpa kelompok'
                  }
                />
                {groupsQuery.isError ? (
                  <div role="alert" className="mt-2 space-y-2 text-sm">
                    <p>
                      Kelompok belum dapat dimuat. Coba lagi atau simpan tanpa
                      kelompok.
                    </p>
                    <DialogButton
                      variant="outline"
                      onClick={() => void groupsQuery.refetch()}
                    >
                      Muat ulang kelompok
                    </DialogButton>
                  </div>
                ) : groupsQuery.data?.length === 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Belum ada kelompok aktif. Buat kelompok dari menu Kelompok
                    Belajar.
                  </p>
                ) : null}
              </FormSection>
            ) : null}
          </fieldset>

          {formError ? (
            <p
              role="alert"
              className="rounded-md border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-3 py-2 text-sm font-medium text-[var(--color-danger)]"
            >
              {formError}
            </p>
          ) : null}
        </DialogBody>
        <DialogFooter
          description={
            issueCount > 0
              ? `${issueCount} validasi perlu diperbaiki sebelum menyimpan.`
              : undefined
          }
        >
          <DialogButton
            variant="outline"
            disabled={isPending}
            onClick={onClose}
          >
            Batal
          </DialogButton>
          <DialogButton type="submit" disabled={isPending}>
            {isPending
              ? 'Menyimpan...'
              : isEditing
                ? 'Simpan Perubahan'
                : 'Simpan Siswa'}
          </DialogButton>
        </DialogFooter>
      </DialogForm>
    </Dialog>
  )
}

function FormField({
  id,
  label,
  value,
  onChange,
  error,
  required = false,
  placeholder,
  type = 'text',
  isPhone = false,
  isCurrency = false,
  leadingText,
  disabled = false,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  required?: boolean
  placeholder?: string
  type?: string
  isPhone?: boolean
  isCurrency?: boolean
  leadingText?: string
  disabled?: boolean
}) {
  return (
    <div className="grid gap-[7px]">
      <FieldLabel id={id} label={label} required={required} />
      <Input
        id={id}
        value={value}
        type={type}
        isPhone={isPhone}
        isCurrency={isCurrency}
        leadingText={leadingText}
        disabled={disabled}
        placeholder={placeholder}
        aria-required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`h-[42px] text-sm ${error ? 'border-[var(--color-danger)] focus-visible:ring-[var(--color-danger)]' : 'border-[var(--color-border)]'}`}
        onChange={(event) => onChange(event.target.value)}
      />
      <FieldError id={id} error={error} />
    </div>
  )
}

function SelectField({
  id,
  label,
  value,
  options,
  onChange,
  error,
  required = false,
  disabled = false,
  placeholder,
}: {
  id: string
  label: string
  value: string
  options: readonly { value: string; label: string }[]
  onChange: (value: string) => void
  error?: string
  required?: boolean
  disabled?: boolean
  placeholder?: string
}) {
  return (
    <div className="grid gap-[7px]">
      <FieldLabel id={id} label={label} required={required} />
      <Select
        id={id}
        value={value}
        disabled={disabled}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        placeholder={placeholder}
        className="h-[42px] py-0 disabled:bg-[var(--color-gray-50)] disabled:text-[var(--color-muted)]"
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
      <FieldError id={id} error={error} />
    </div>
  )
}

function FieldLabel({
  id,
  label,
  required,
}: {
  id: string
  label: string
  required: boolean
}) {
  return (
    <Label
      htmlFor={id}
      className="flex items-center gap-1 text-[13px] font-bold"
    >
      {label}
      {required ? (
        <span className="text-[var(--color-danger)]" aria-hidden="true">
          *
        </span>
      ) : null}
    </Label>
  )
}

function FieldError({ id, error }: { id: string; error?: string }) {
  return error ? (
    <p
      id={`${id}-error`}
      className="text-xs font-semibold text-[var(--color-danger)]"
    >
      {error}
    </p>
  ) : null
}

function getMutationError(error: unknown, isEditing: boolean) {
  if (error instanceof ApiError && error.status === 404) {
    return 'Siswa, orang tua, atau kelompok yang dipilih sudah tidak tersedia. Muat ulang data lalu coba lagi.'
  }
  if (!isEditing && error instanceof ApiError && error.status === 409) {
    return 'Data belum dapat disimpan. Periksa kembali pilihan orang tua dan konfigurasi kelompok.'
  }
  if (error instanceof ApiError && error.status === 403) {
    return isEditing
      ? 'Anda tidak memiliki izin untuk mengubah data siswa.'
      : 'Anda tidak memiliki izin untuk menambahkan siswa.'
  }
  return isEditing
    ? 'Data siswa belum dapat diperbarui. Silakan coba lagi.'
    : 'Data siswa belum dapat disimpan. Silakan coba lagi.'
}
