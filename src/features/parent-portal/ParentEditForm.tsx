import { type FormEvent, useId, useState } from 'react'
import type { Schema } from 'yup'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { getYupFieldErrors, type FormFieldErrors } from '@/lib/yup-validation'
import { ApiError } from '@/services/api-client'
import { parentError } from './parent-format'

export type ParentEditField = {
  name: string
  label: string
  value: string
  type?: 'email' | 'tel'
  maxLength?: number
  autoComplete?: string
  optional?: boolean
  multiline?: boolean
  options?: readonly { value: string; label: string }[]
  placeholder?: string
}

export function ParentEditForm<T>({
  fields,
  schema,
  save,
  pending,
  error,
  success,
  successMessage,
  reset,
}: {
  fields: readonly ParentEditField[]
  schema: Schema<T>
  save: (input: T) => void
  pending: boolean
  error: Error | null
  success: boolean
  successMessage: string
  reset: () => void
}) {
  const formId = useId()
  const [errors, setErrors] = useState<FormFieldErrors<string>>({})

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    const values = Object.fromEntries(new FormData(event.currentTarget))
    try {
      const input = schema.validateSync(values, { abortEarly: false })
      setErrors({})
      save(input)
    } catch (validationError) {
      setErrors(getYupFieldErrors<string>(validationError))
    }
  }

  return (
    <form onSubmit={handleSubmit} aria-busy={pending} noValidate>
      <fieldset disabled={pending} className="grid min-w-0 gap-3">
        {fields.map((field) => {
          const id = `${formId}-${field.name}`
          const fieldError = errors[field.name]
          const props = {
            id,
            name: field.name,
            defaultValue: field.value,
            required: !field.optional,
            'aria-invalid': Boolean(fieldError),
            'aria-describedby': fieldError ? `${id}-error` : undefined,
            onChange: () => {
              setErrors((current) => ({ ...current, [field.name]: undefined }))
              reset()
            },
          }

          return (
            <div key={field.name} className="grid min-w-0 gap-1.5">
              <label htmlFor={id} className="text-xs font-bold leading-4">
                {field.label}
                {!field.optional ? (
                  <span
                    className="ml-1 text-[var(--color-danger)]"
                    aria-hidden="true"
                  >
                    *
                  </span>
                ) : null}
              </label>
              {field.options ? (
                <Select
                  {...props}
                  aria-label={field.label}
                  placeholder={field.placeholder}
                  className="h-[42px] py-0 disabled:bg-[var(--color-gray-50)] disabled:text-[var(--color-muted)]"
                >
                  {field.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              ) : field.multiline ? (
                <textarea
                  {...props}
                  rows={3}
                  maxLength={field.maxLength}
                  className="w-full resize-y rounded-md border border-input bg-card px-[11px] py-2 text-[13px] focus-visible:ring-2 focus-visible:ring-ring"
                />
              ) : (
                <Input
                  {...props}
                  type={field.type ?? 'text'}
                  autoComplete={field.autoComplete}
                  maxLength={field.maxLength}
                  className="h-[38px] bg-card px-[11px] text-[13px]"
                />
              )}
              {fieldError ? (
                <p
                  id={`${id}-error`}
                  role="alert"
                  className="text-xs text-danger"
                >
                  {fieldError}
                </p>
              ) : null}
            </div>
          )
        })}
        <Button type="submit" size="lg" className="mt-4">
          {pending ? 'Menyimpan...' : 'Simpan'}
        </Button>
      </fieldset>
      {error ? (
        <p
          role="alert"
          className="mt-3 rounded-md border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-3 text-xs text-danger"
        >
          {error instanceof ApiError &&
          (error.status === 403 || error.status === 404)
            ? parentError(error)
            : 'Perubahan belum dapat disimpan. Periksa data yang diisi lalu coba lagi.'}
        </p>
      ) : null}
      {success ? (
        <p
          role="status"
          className="mt-3 rounded-md border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-3 text-xs text-[var(--color-success)]"
        >
          {successMessage}
        </p>
      ) : null}
    </form>
  )
}
