import { useId, useState, type FormEvent, type ReactNode } from 'react'
import * as yup from 'yup'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogButton,
  DialogFooter,
  DialogForm,
} from '@/components/ui/dialog'
import { FormSection } from '@/components/ui/form-section'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import {
  formatIndonesianPhoneNumber,
  toIndonesianPhoneDigits,
} from '@/lib/indonesian-phone'
import type { EntityStatus } from '@/features/students/api/students-api'
import { getYupValidationMessage } from '@/lib/yup-validation'
import { ApiError } from '@/services/api-client'
import type {
  Parent,
  ParentChild,
  ParentInput,
  ParentSaveInput,
} from '../api/parents-api'
import {
  useCreateParentAccount,
  useParent,
  useSaveParent,
} from '../hooks/use-parents'
import { ParentChildrenSelect } from './ParentChildrenSelect'

const profileSchema: yup.ObjectSchema<ParentInput> = yup.object({
  name: yup
    .string()
    .trim()
    .required('Nama orang tua wajib diisi.')
    .min(2, 'Nama minimal 2 karakter.')
    .max(150, 'Nama maksimal 150 karakter.'),
  phoneNumber: yup
    .string()
    .transform((value: unknown) =>
      typeof value === 'string' ? toIndonesianPhoneDigits(value) : value,
    )
    .required('Nomor HP wajib diisi.')
    .min(6, 'Nomor HP minimal 6 angka.')
    .max(17, 'Nomor HP maksimal 17 angka setelah +62.'),
  contactEmail: yup
    .string()
    .trim()
    .lowercase()
    .required('Email kontak wajib diisi.')
    .email('Format email kontak belum valid.')
    .max(150, 'Email kontak maksimal 150 karakter.'),
  status: yup
    .mixed<EntityStatus>()
    .oneOf(['active', 'inactive'])
    .required('Pilih status orang tua.'),
})

const accountSchema = yup.object({
  email: yup
    .string()
    .trim()
    .lowercase()
    .required('Email login wajib diisi.')
    .email('Format email login belum valid.')
    .max(150, 'Email login maksimal 150 karakter.'),
  password: yup
    .string()
    .required('Kata sandi wajib diisi.')
    .min(12, 'Kata sandi minimal 12 karakter.')
    .max(128, 'Kata sandi maksimal 128 karakter.'),
  confirmation: yup
    .string()
    .required('Ulangi kata sandi.')
    .oneOf([yup.ref('password')], 'Konfirmasi kata sandi tidak sama.'),
})

export function ParentFormDialog({
  parent,
  onClose,
  onSaved,
}: {
  parent?: Parent
  onClose: () => void
  onSaved: (parent: Parent) => void
}) {
  const id = useId()
  const [validation, setValidation] = useState('')
  const [selectedChildren, setSelectedChildren] = useState<ParentChild[]>()
  const parentDetails = useParent(parent?.id ?? '')
  const canSave = !parent || Boolean(parentDetails.data)
  const mutation = useSaveParent()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mutation.isPending || !canSave) return
    mutation.reset()
    setValidation('')
    const data = Object.fromEntries(new FormData(event.currentTarget))
    let input: ParentSaveInput
    try {
      const profile = profileSchema.validateSync(data)
      input = {
        ...profile,
        phoneNumber: formatIndonesianPhoneNumber(profile.phoneNumber),
        ...(selectedChildren
          ? { studentIds: selectedChildren.map(({ id }) => id) }
          : {}),
      }
    } catch (error) {
      setValidation(
        getYupValidationMessage(error, 'Periksa kembali data orang tua.'),
      )
      return
    }
    mutation.mutate(parent ? { id: parent.id, data: input } : { data: input }, {
      onSuccess: onSaved,
    })
  }

  return (
    <Dialog
      title={parent ? 'Ubah Data Orang Tua' : 'Tambah Orang Tua'}
      size="medium"
      onDismiss={onClose}
      isPending={mutation.isPending}
    >
      <DialogForm onSubmit={submit}>
        <DialogBody>
          <fieldset disabled={mutation.isPending} className="space-y-3">
            <FormSection
              title="Data Orang Tua"
              description="Identitas dan informasi kontak orang tua."
            >
              <div className="grid gap-3.5 sm:grid-cols-2">
                <ParentField id={`${id}-name`} label="Nama orang tua">
                  <Input
                    id={`${id}-name`}
                    name="name"
                    autoComplete="name"
                    defaultValue={parent?.name}
                    required
                    minLength={2}
                    maxLength={150}
                    placeholder="Masukkan nama orang tua"
                  />
                </ParentField>
                <ParentField id={`${id}-phone`} label="Nomor HP">
                  <Input
                    id={`${id}-phone`}
                    name="phoneNumber"
                    type="tel"
                    isPhone
                    autoComplete="tel-national"
                    defaultValue={toIndonesianPhoneDigits(parent?.phoneNumber)}
                    placeholder="Masukkan nomor HP"
                    required
                  />
                </ParentField>
                <ParentField id={`${id}-email`} label="Email kontak">
                  <Input
                    id={`${id}-email`}
                    name="contactEmail"
                    type="email"
                    autoComplete="email"
                    defaultValue={parent?.contactEmail}
                    required
                    maxLength={150}
                    placeholder="Masukkan email orang tua"
                  />
                </ParentField>
                <ParentField id={`${id}-status`} label="Status">
                  <Select
                    id={`${id}-status`}
                    name="status"
                    defaultValue={parent?.status ?? 'active'}
                  >
                    <option value="active">Aktif</option>
                    <option value="inactive">Nonaktif</option>
                  </Select>
                </ParentField>
              </div>
            </FormSection>
            <FormSection
              title="Data Anak"
              description="Pilih satu atau beberapa siswa. Menghapus siswa dari pilihan akan memutus hubungannya setelah disimpan."
            >
              {parent && !canSave ? (
                parentDetails.isError ? (
                  <div
                    role="alert"
                    className="flex flex-wrap items-center gap-2 text-sm"
                  >
                    Data anak belum dapat dimuat.
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void parentDetails.refetch()}
                    >
                      Coba lagi
                    </Button>
                  </div>
                ) : (
                  <p role="status" className="text-sm text-muted-foreground">
                    Memuat data anak…
                  </p>
                )
              ) : (
                <ParentChildrenSelect
                  selected={
                    selectedChildren ?? parentDetails.data?.students ?? []
                  }
                  onChange={setSelectedChildren}
                  disabled={mutation.isPending}
                />
              )}
            </FormSection>
            <DialogError
              message={
                validation ||
                (mutation.isError ? parentMutationError(mutation.error) : '')
              }
            />
          </fieldset>
        </DialogBody>
        <SaveFooter
          onClose={onClose}
          pending={mutation.isPending}
          disabled={!canSave}
          label={mutation.isPending ? 'Menyimpan...' : 'Simpan'}
        />
      </DialogForm>
    </Dialog>
  )
}

export function ParentStatusDialog({
  parent,
  onClose,
  onSaved,
}: {
  parent: Parent
  onClose: () => void
  onSaved: (parent: Parent) => void
}) {
  const mutation = useSaveParent()
  const deactivate = parent.status === 'active'
  const action = deactivate ? 'Nonaktifkan Orang Tua' : 'Aktifkan Orang Tua'

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mutation.isPending) return
    mutation.mutate(
      { id: parent.id, data: { status: deactivate ? 'inactive' : 'active' } },
      { onSuccess: onSaved },
    )
  }

  return (
    <Dialog
      title={action}
      size="small"
      onDismiss={onClose}
      isPending={mutation.isPending}
    >
      <DialogForm onSubmit={submit}>
        <DialogBody>
          <p className="text-sm">
            {deactivate
              ? `Profil ${parent.name} akan dinonaktifkan. Jika sudah memiliki akun, akses ke portal akan dihentikan.`
              : `Profil ${parent.name} akan aktif dan tersedia untuk dipilih saat mengelola data siswa.`}
          </p>
          <DialogError
            message={
              mutation.isError ? parentMutationError(mutation.error) : ''
            }
          />
        </DialogBody>
        <SaveFooter
          onClose={onClose}
          pending={mutation.isPending}
          label={action}
          danger={deactivate}
        />
      </DialogForm>
    </Dialog>
  )
}

export function ParentAccountDialog({
  parent,
  onClose,
  onSaved,
}: {
  parent: Parent
  onClose: () => void
  onSaved: () => void
}) {
  const id = useId()
  const [validation, setValidation] = useState('')
  const mutation = useCreateParentAccount(parent.id)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mutation.isPending) return
    mutation.reset()
    setValidation('')
    const data = Object.fromEntries(new FormData(event.currentTarget))
    let input: yup.InferType<typeof accountSchema>
    try {
      input = accountSchema.validateSync(data)
    } catch (error) {
      setValidation(
        getYupValidationMessage(error, 'Periksa kembali data akun.'),
      )
      return
    }
    mutation.mutate(
      { email: input.email, password: input.password },
      { onSuccess: onSaved },
    )
  }

  return (
    <Dialog
      title="Buat Akun Portal"
      size="small"
      onDismiss={onClose}
      isPending={mutation.isPending}
    >
      <DialogForm onSubmit={submit}>
        <DialogBody>
          <p className="text-sm text-muted-foreground">
            Atur akses portal untuk {parent.name}.
          </p>
          <fieldset disabled={mutation.isPending} className="mt-4 grid gap-3.5">
            <ParentField id={`${id}-email`} label="Email login">
              <Input
                id={`${id}-email`}
                name="email"
                type="email"
                defaultValue={parent.contactEmail}
                autoComplete="username"
                required
                maxLength={150}
              />
            </ParentField>
            <ParentField id={`${id}-password`} label="Kata sandi">
              <Input
                id={`${id}-password`}
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                aria-describedby={`${id}-password-hint`}
              />
              <p
                id={`${id}-password-hint`}
                className="text-xs text-muted-foreground"
              >
                Gunakan minimal 12 karakter.
              </p>
            </ParentField>
            <ParentField
              id={`${id}-confirmation`}
              label="Konfirmasi kata sandi"
            >
              <Input
                id={`${id}-confirmation`}
                name="confirmation"
                type="password"
                autoComplete="new-password"
                required
                maxLength={128}
              />
            </ParentField>
            <DialogError
              message={
                validation ||
                (mutation.isError
                  ? parentMutationError(mutation.error, true)
                  : '')
              }
            />
          </fieldset>
        </DialogBody>
        <SaveFooter
          onClose={onClose}
          pending={mutation.isPending}
          label="Buat Akun"
        />
      </DialogForm>
    </Dialog>
  )
}

function ParentField({
  id,
  label,
  children,
}: {
  id: string
  label: string
  children: ReactNode
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id} className="text-[13px] font-bold">
        {label}
      </Label>
      {children}
    </div>
  )
}

function SaveFooter({
  onClose,
  pending,
  label,
  disabled = false,
  danger = false,
}: {
  onClose: () => void
  pending: boolean
  label: string
  disabled?: boolean
  danger?: boolean
}) {
  return (
    <DialogFooter>
      <DialogButton variant="outline" disabled={pending} onClick={onClose}>
        Batal
      </DialogButton>
      <DialogButton
        type="submit"
        variant={danger ? 'destructive' : 'default'}
        disabled={pending || disabled}
      >
        {pending ? 'Menyimpan…' : label}
      </DialogButton>
    </DialogFooter>
  )
}

function DialogError({ message }: { message: string }) {
  return message ? (
    <p role="alert" className="mt-3 text-sm font-medium text-destructive">
      {message}
    </p>
  ) : null
}

function parentMutationError(error: unknown, account = false) {
  const status = error instanceof ApiError ? error.status : undefined
  if (status === 401 || status === 403)
    return 'Anda tidak memiliki izin untuk menyimpan perubahan ini.'
  if (status === 404) return 'Data yang dipilih sudah tidak tersedia.'
  if (status === 409 && account)
    return 'Akun belum dapat dibuat. Periksa status profil dan ketersediaan email login.'
  return account
    ? 'Akun portal belum dapat dibuat. Silakan coba lagi.'
    : 'Data orang tua belum dapat disimpan. Silakan coba lagi.'
}
