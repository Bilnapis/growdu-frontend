import { type FormEvent, useId, useState } from 'react'
import * as yup from 'yup'

import { Input } from '@/components/ui/input'
import {
  DialogBody,
  DialogButton,
  DialogFooter,
  DialogForm,
} from '@/components/ui/dialog'
import { getYupFieldErrors, type FormFieldErrors } from '@/lib/yup-validation'
import { ApiError } from '@/services/api-client'
import type {
  AccountProfile,
  AccountProfileInput,
} from '../api/account-profile-api'
import type { useUpdateAccountProfile } from '../hooks/use-account-profile'

const fields = [
  {
    name: 'name',
    label: 'Nama',
    type: 'text',
    autoComplete: 'name',
    maxLength: 150,
  },
  {
    name: 'phoneNumber',
    label: 'Nomor HP',
    type: 'tel',
    autoComplete: 'tel',
    maxLength: 20,
  },
  {
    name: 'email',
    label: 'Email',
    type: 'email',
    autoComplete: 'email',
    maxLength: 150,
  },
] as const

const schema: yup.ObjectSchema<AccountProfileInput> = yup.object({
  name: yup
    .string()
    .trim()
    .min(2, 'Nama minimal 2 karakter.')
    .max(150)
    .required('Nama wajib diisi.'),
  phoneNumber: yup
    .string()
    .trim()
    .min(6, 'Nomor HP minimal 6 karakter.')
    .max(20, 'Nomor HP maksimal 20 karakter.')
    .required('Nomor HP wajib diisi.'),
  email: yup
    .string()
    .trim()
    .lowercase()
    .email('Masukkan email yang valid.')
    .max(150)
    .required('Email wajib diisi.'),
})

export function AccountProfileForm({
  profile,
  mutation,
  onDismiss,
}: {
  profile: AccountProfile
  mutation: ReturnType<typeof useUpdateAccountProfile>
  onDismiss: () => void
}) {
  const formId = useId()
  const [form, setForm] = useState<AccountProfileInput>(() => ({
    name: profile.name,
    phoneNumber: profile.phoneNumber,
    email: profile.email,
  }))
  const [errors, setErrors] = useState<
    FormFieldErrors<keyof AccountProfileInput>
  >({})

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mutation.isPending) return

    try {
      const input = schema.validateSync(form, { abortEarly: false })
      setErrors({})
      mutation.mutate(input)
    } catch (error) {
      setErrors(getYupFieldErrors<keyof AccountProfileInput>(error))
    }
  }

  return (
    <DialogForm
      onSubmit={handleSubmit}
      noValidate
      aria-busy={mutation.isPending}
    >
      <DialogBody>
        <fieldset disabled={mutation.isPending} className="grid min-w-0 gap-3">
          <legend className="sr-only">Data diri akun</legend>
          {fields.map((field) => {
            const id = `${formId}-${field.name}`
            const error = errors[field.name]
            return (
              <div key={field.name} className="grid min-w-0 gap-1.5">
                <label htmlFor={id} className="text-xs font-bold leading-4">
                  {field.label}
                  <span
                    className="ml-1 text-[var(--color-danger)]"
                    aria-hidden="true"
                  >
                    *
                  </span>
                </label>
                <Input
                  id={id}
                  name={field.name}
                  type={field.type}
                  autoComplete={field.autoComplete}
                  value={form[field.name]}
                  required
                  maxLength={field.maxLength}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? `${id}-error` : undefined}
                  onChange={(event) => {
                    setForm((current) => ({
                      ...current,
                      [field.name]: event.target.value,
                    }))
                    setErrors((current) => ({
                      ...current,
                      [field.name]: undefined,
                    }))
                    mutation.reset()
                  }}
                  className="h-[38px] bg-card px-[11px] text-[13px]"
                />
                {error ? (
                  <p
                    id={`${id}-error`}
                    className="text-xs text-[var(--color-danger)]"
                    role="alert"
                  >
                    {error}
                  </p>
                ) : null}
              </div>
            )
          })}
        </fieldset>
        {mutation.isError ? (
          <p
            role="alert"
            className="rounded-md border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-3 text-xs text-[var(--color-danger)]"
          >
            {mutation.error instanceof ApiError && mutation.error.status === 409
              ? 'Email sudah digunakan. Silakan gunakan email lain.'
              : 'Data diri belum dapat disimpan. Silakan coba lagi.'}
          </p>
        ) : null}
        {mutation.isSuccess ? (
          <p
            role="status"
            className="rounded-md border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-3 text-xs text-[var(--color-success)]"
          >
            Data diri berhasil diperbarui.
          </p>
        ) : null}
      </DialogBody>
      <DialogFooter>
        <DialogButton
          variant="outline"
          disabled={mutation.isPending}
          onClick={onDismiss}
        >
          Batal
        </DialogButton>
        <DialogButton type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Menyimpan...' : 'Simpan'}
        </DialogButton>
      </DialogFooter>
    </DialogForm>
  )
}
