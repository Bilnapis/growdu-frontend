import { useEffect, useId, useState } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { getStudents } from '@/features/students/api/students-api'
import { studentsQueryKey } from '@/features/students/hooks/use-students'
import type { ParentChild } from '../api/parents-api'

export function ParentChildrenSelect({
  selected,
  onChange,
  disabled,
}: {
  selected: ParentChild[]
  onChange: (children: ParentChild[]) => void
  disabled: boolean
}) {
  const id = useId()
  const [search, setSearch] = useState('')
  const [querySearch, setQuerySearch] = useState('')
  const trimmedSearch = search.trim().slice(0, 100)
  const searchPending = trimmedSearch !== querySearch
  const query = useInfiniteQuery({
    queryKey: [...studentsQueryKey, 'parent-child-options', querySearch],
    queryFn: ({ pageParam, signal }) =>
      getStudents({ page: pageParam, limit: 20, search: querySearch }, signal),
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

  const selectedIds = new Set(selected.map((student) => student.id))
  const options = new Map<string, ParentChild>()
  for (const page of query.data?.pages ?? []) {
    for (const { id, name } of page.data) options.set(id, { id, name })
  }

  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className="text-[13px] font-bold">
        Pilih siswa
      </Label>
      <Select
        id={id}
        value=""
        disabled={disabled}
        search={{
          placeholder: 'Cari nama atau kode siswa…',
          loading: searchPending || query.isPending,
          loadingMore: query.isFetchingNextPage,
          onChange: setSearch,
          onReachEnd: () => {
            if (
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
              Daftar siswa gagal dimuat.
            </p>
          ) : undefined,
        }}
        onChange={(event) => {
          const student = options.get(event.target.value)
          if (student && !selectedIds.has(student.id)) {
            onChange([...selected, student])
          }
        }}
      >
        <option value="" hidden>
          Pilih siswa
        </option>
        {Array.from(options.values(), (student) => (
          <option
            key={student.id}
            value={student.id}
            disabled={selectedIds.has(student.id)}
          >
            {student.name}
            {selectedIds.has(student.id) ? ' (terpilih)' : ''}
          </option>
        ))}
      </Select>
      {query.isError ? (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
          {query.isFetchNextPageError
            ? 'Pilihan siswa berikutnya belum dapat dimuat.'
            : 'Daftar siswa belum dapat dimuat.'}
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
      {selected.length ? (
        <ul aria-label="Siswa terpilih" className="flex flex-wrap gap-2">
          {selected.map((student) => (
            <li
              key={student.id}
              className="flex min-w-0 max-w-full items-center gap-1 rounded-full bg-accent ps-3 text-sm"
            >
              <span className="min-w-0 break-words">{student.name}</span>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-8 w-8 shrink-0"
                aria-label={`Hapus ${student.name} dari pilihan`}
                disabled={disabled}
                onClick={() =>
                  onChange(selected.filter(({ id }) => id !== student.id))
                }
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
