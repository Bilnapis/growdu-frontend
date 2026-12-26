import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { TablePagination } from '@/components/ui/table-pagination'
import { useParents } from '@/features/parents/hooks/use-parents'

export type ParentOption = { id: string; name: string; contactEmail: string }

export function StudentParentSelect({
  selected,
  original,
  onSelect,
  required,
  disabled,
  error,
}: {
  selected: ParentOption | null
  original: ParentOption | null
  onSelect: (parent: ParentOption | null) => void
  required: boolean
  disabled: boolean
  error?: string
}) {
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ search: '', page: 1 })
  const trimmedSearch = search.trim().slice(0, 100)
  const searchPending = trimmedSearch !== filters.search
  const query = useParents({ ...filters, limit: 20, status: 'active' })

  useEffect(() => {
    if (!searchPending) return
    const timer = window.setTimeout(() => {
      setFilters({ search: trimmedSearch, page: 1 })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [trimmedSearch, searchPending])

  const options: ParentOption[] = query.isError ? [] : (query.data?.data ?? [])
  const showOriginal =
    original &&
    !filters.search &&
    filters.page === 1 &&
    !options.some(({ id }) => id === original.id)
  const visibleOptions = showOriginal ? [original, ...options] : options
  const retainSelection =
    selected && !visibleOptions.some(({ id }) => id === selected.id)
  const hasNoActiveParents =
    !searchPending && !filters.search && query.data?.meta.total === 0
  const isReplacement = original && selected && original.id !== selected.id

  return (
    <div className="grid gap-2">
      <Label htmlFor="student-parent" className="text-[13px] font-bold">
        Orang tua{' '}
        {required ? (
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
        ) : null}
      </Label>
      <Select
        id="student-parent"
        aria-label="Orang tua utama"
        required={required}
        disabled={disabled}
        value={selected?.id ?? ''}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'student-parent-error' : undefined}
        search={{
          placeholder: 'Cari nama, nomor HP, atau email…',
          loading: searchPending || query.isPending,
          onChange: setSearch,
          emptyContent: query.isError ? (
            <p role="status" className="px-3 py-2 text-muted-foreground">
              Data orang tua gagal dimuat.
            </p>
          ) : undefined,
        }}
        onChange={(event) => {
          const id = event.target.value
          if (!id) onSelect(null)
          else {
            const option = visibleOptions.find((parent) => parent.id === id)
            if (option) onSelect(option)
          }
        }}
      >
        <option value="" hidden={required || Boolean(original)}>
          {required ? 'Pilih orang tua' : 'Belum terhubung'}
        </option>
        {retainSelection ? (
          <option value={selected.id} hidden>
            {optionLabel(selected)}
          </option>
        ) : null}
        {visibleOptions.map((option) => (
          <option key={option.id} value={option.id}>
            {optionLabel(option)}
          </option>
        ))}
      </Select>
      {error ? (
        <p
          id="student-parent-error"
          className="text-xs font-semibold text-destructive"
        >
          {error}
        </p>
      ) : null}
      {query.isError ? (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
          Data orang tua belum dapat dimuat.
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled}
            onClick={() => void query.refetch()}
          >
            Coba lagi
          </Button>
        </div>
      ) : null}
      {hasNoActiveParents ? (
        <p className="text-sm text-muted-foreground">
          Belum ada orang tua aktif.{' '}
          {disabled ? null : (
            <Link
              className="font-semibold text-primary-text underline"
              to="/parents/new"
            >
              Tambah Orang Tua
            </Link>
          )}
        </p>
      ) : null}
      {isReplacement ? (
        <p className="text-sm text-muted-foreground" role="status">
          Setelah disimpan, {original.name} akan kehilangan akses portal ke
          siswa ini.
        </p>
      ) : null}
      {!disabled &&
      !searchPending &&
      query.data &&
      query.data.meta.totalPages > 1 ? (
        <TablePagination
          meta={query.data.meta}
          itemLabel="orang tua"
          ariaLabel="Halaman pilihan orang tua"
          onPageChange={(page) =>
            setFilters((current) => ({ ...current, page }))
          }
        />
      ) : null}
    </div>
  )
}

function optionLabel({ name, contactEmail }: ParentOption) {
  return `${name} · ${contactEmail}`
}
