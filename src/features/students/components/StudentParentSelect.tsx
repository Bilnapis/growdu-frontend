import { useEffect, useState } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { getParents, parentsQueryKey } from '@/features/parents/api/parents-api'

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
  const [querySearch, setQuerySearch] = useState('')
  const trimmedSearch = search.trim().slice(0, 100)
  const searchPending = trimmedSearch !== querySearch
  const query = useInfiniteQuery({
    queryKey: [...parentsQueryKey, 'student-parent-options', querySearch],
    queryFn: ({ pageParam, signal }) =>
      getParents(
        { page: pageParam, limit: 20, status: 'active', search: querySearch },
        signal,
      ),
    initialPageParam: 1,
    getNextPageParam: ({ meta }) =>
      meta.page < meta.totalPages ? meta.page + 1 : undefined,
  })

  useEffect(() => {
    if (!searchPending) return
    const timer = window.setTimeout(() => {
      setQuerySearch(trimmedSearch)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [trimmedSearch, searchPending])

  const options = new Map<string, ParentOption>()
  if (original && !querySearch) options.set(original.id, original)
  for (const page of query.data?.pages ?? []) {
    for (const parent of page.data) options.set(parent.id, parent)
  }
  const retainSelection = selected && !options.has(selected.id)
  const hasNoActiveParents =
    !searchPending && !querySearch && query.data?.pages[0]?.meta.total === 0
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
          loadingMore: query.isFetchingNextPage,
          onChange: setSearch,
          onReachEnd: () => {
            if (
              !disabled &&
              !searchPending &&
              query.hasNextPage &&
              !query.isFetching &&
              !query.isError
            ) {
              void query.fetchNextPage({ cancelRefetch: false })
            }
          },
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
            const option = options.get(id)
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
        {Array.from(options.values(), (option) => (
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
          {query.isFetchNextPageError
            ? 'Pilihan orang tua berikutnya belum dapat dimuat.'
            : 'Data orang tua belum dapat dimuat.'}
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled}
            onClick={() =>
              void (query.isFetchNextPageError
                ? query.fetchNextPage()
                : query.refetch())
            }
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
    </div>
  )
}

function optionLabel({ name, contactEmail }: ParentOption) {
  return `${name} · ${contactEmail}`
}
