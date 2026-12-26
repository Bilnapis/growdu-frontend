import { useEffect, useId, useState } from 'react'
import { X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { TablePagination } from '@/components/ui/table-pagination'
import { useStudents } from '@/features/students/hooks/use-students'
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
  const [filters, setFilters] = useState({ page: 1, search: '' })
  const trimmedSearch = search.trim().slice(0, 100)
  const searchPending = trimmedSearch !== filters.search
  const query = useStudents({ ...filters, limit: 20 })

  useEffect(() => {
    if (!searchPending) return
    const timer = window.setTimeout(() => {
      setFilters({ page: 1, search: trimmedSearch })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [trimmedSearch, searchPending])

  const selectedIds = new Set(selected.map((student) => student.id))
  const options = query.isError ? [] : (query.data?.data ?? [])
  const meta = query.data?.meta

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
          onChange: setSearch,
          emptyContent: query.isError ? (
            <p role="status" className="px-3 py-2 text-muted-foreground">
              Daftar siswa gagal dimuat.
            </p>
          ) : undefined,
        }}
        onChange={(event) => {
          const student = options.find(
            (option) => option.id === event.target.value,
          )
          if (student && !selectedIds.has(student.id)) {
            onChange([...selected, { id: student.id, name: student.name }])
          }
        }}
      >
        <option value="" hidden>
          Pilih siswa
        </option>
        {options.map((student) => (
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
          Daftar siswa belum dapat dimuat.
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
      {!disabled && !searchPending && meta && meta.totalPages > 1 ? (
        <TablePagination
          meta={meta}
          itemLabel="siswa"
          ariaLabel="Halaman pilihan siswa"
          onPageChange={(page) =>
            setFilters((current) => ({ ...current, page }))
          }
        />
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
