import { useState, type FormEvent } from 'react'
import { Eye, Pencil, Trash2, UserCheck, UserRoundX, Users } from 'lucide-react'
import { Outlet, useNavigate } from 'react-router-dom'

import { AddButton } from '@/components/ui/add-button'
import { Card } from '@/components/ui/card'
import { DebouncedSearchInput } from '@/components/ui/debounced-search-input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { SummaryCard, SummaryCardGrid } from '@/components/ui/summary-card'
import { TableEmptyState } from '@/components/ui/table-empty-state'
import { TablePagination } from '@/components/ui/table-pagination'
import { DeleteRecordDialog } from '@/components/ui/delete-record-dialog'
import { TableRowActions } from '@/components/ui/table-row-actions'
import { TableSkeletonRows } from '@/components/ui/table-skeleton-rows'
import type { Parent, ParentFilters } from '../api/parents-api'
import {
  useDeleteParent,
  useParents,
  useParentsSummary,
} from '../hooks/use-parents'
import { ParentFormDialog, ParentStatusDialog } from './ParentDialogs'
import { ParentLoadError, ParentStatusBadge } from './ParentStates'

const pageSize = 5

export function ParentManagement() {
  const navigate = useNavigate()
  const [deleting, setDeleting] = useState<Parent | null>(null)
  const deleteMutation = useDeleteParent()
  const [filters, setFilters] = useState<ParentFilters>({
    page: 1,
    limit: pageSize,
  })
  const [dialog, setDialog] = useState<{
    kind: 'edit' | 'status'
    parent: Parent
  } | null>(null)
  const [notice, setNotice] = useState('')
  const parents = useParents(filters)
  const summary = useParentsSummary()

  function search(value: string) {
    setFilters((current) => ({
      ...current,
      page: 1,
      search: value.trim().slice(0, 100) || undefined,
    }))
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = new FormData(event.currentTarget).get('search')
    if (typeof value === 'string') search(value)
  }

  function handleSaved(parent: Parent) {
    setNotice(
      dialog?.kind === 'status'
        ? `${parent.name} berhasil ${parent.status === 'active' ? 'diaktifkan' : 'dinonaktifkan'}.`
        : 'Data orang tua berhasil diperbarui.',
    )
    setDialog(null)
    setFilters((current) =>
      current.search || current.status ? { ...current, page: 1 } : current,
    )
  }

  const data = parents.data?.data ?? []
  const meta = parents.data?.meta
  const summaryData = summary.data

  return (
    <div className="min-w-0" aria-labelledby="parents-title">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h1
            id="parents-title"
            tabIndex={-1}
            className="text-[26px] font-bold leading-tight"
          >
            Data Orang Tua
          </h1>
          <p className="text-sm leading-[1.3] text-muted-foreground">
            Kelola profil dan kontak orang tua siswa.
          </p>
        </div>
        <AddButton
          id="add-parent"
          onClick={() => void navigate('/parents/new')}
        >
          Tambah Orang Tua
        </AddButton>
      </header>

      <SummaryCardGrid
        label="Ringkasan orang tua"
        columns={3}
        mobileColumns={2}
        isLoading={summary.isPending}
      >
        <SummaryCard
          icon={Users}
          label="Total Orang Tua"
          value={summaryData ? summaryData.active + summaryData.inactive : null}
        />
        <SummaryCard
          icon={UserCheck}
          label="Orang Tua Aktif"
          value={summaryData?.active}
          tone="success"
        />
        <SummaryCard
          icon={UserRoundX}
          label="Nonaktif"
          value={summaryData?.inactive}
          tone="muted"
        />
      </SummaryCardGrid>
      {summary.isError ? (
        <ParentLoadError
          error={summary.error}
          message="Ringkasan orang tua belum dapat dimuat."
          onRetry={() => void summary.refetch()}
        />
      ) : null}
      {notice ? (
        <p
          role="status"
          className="mt-3 rounded-md bg-[var(--color-success-bg)] px-3 py-2 text-sm text-[var(--color-success)]"
        >
          {notice}
        </p>
      ) : null}

      <Card className="mt-5 min-h-[560px] p-4 shadow-none sm:p-[18px]">
        <form
          className="flex flex-col gap-3 md:flex-row md:items-center"
          onSubmit={handleSearch}
        >
          <div className="min-w-0 flex-1">
            <Label htmlFor="parent-search" className="sr-only">
              Cari orang tua
            </Label>
            <DebouncedSearchInput
              id="parent-search"
              name="search"
              value={filters.search}
              onSearch={search}
              placeholder="Cari nama, nomor HP, atau email"
              maxLength={100}
            />
          </div>
          <div>
            <Label htmlFor="parent-status-filter" className="sr-only">
              Filter status orang tua
            </Label>
            <Select
              id="parent-status-filter"
              value={filters.status ?? ''}
              className="h-10 min-w-28 text-[13px] font-semibold"
              onChange={(event) => {
                const status = event.target.value
                setFilters((current) => ({
                  ...current,
                  page: 1,
                  status:
                    status === 'active' || status === 'inactive'
                      ? status
                      : undefined,
                }))
              }}
            >
              <option value="">Semua status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </Select>
          </div>
        </form>

        {parents.isError ? (
          <ParentLoadError
            error={parents.error}
            message="Daftar orang tua belum dapat dimuat."
            onRetry={() => void parents.refetch()}
          />
        ) : null}
        {parents.isPending || data.length > 0 ? (
          <div
            className="mt-[14px] overflow-x-auto rounded-md border focus-visible:ring-2 focus-visible:ring-ring"
            role="region"
            aria-label="Tabel data orang tua"
            tabIndex={0}
          >
            <table className="w-full min-w-[720px] border-collapse text-left text-[13px]">
              <caption className="sr-only">Daftar orang tua bimbel</caption>
              <thead className="bg-slate-50 text-muted-foreground">
                <tr className="h-11">
                  {[
                    'Nama Orang Tua',
                    'Anak',
                    'Nomor HP',
                    'Email Kontak',
                    'Status',
                    'Aksi',
                  ].map((label) => (
                    <th key={label} scope="col" className="px-[18px] font-bold">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody
                className="divide-y divide-slate-100"
                aria-busy={parents.isPending}
              >
                {parents.isPending ? (
                  <TableSkeletonRows
                    columns={6}
                    rows={pageSize}
                    label="Memuat daftar orang tua…"
                  />
                ) : null}
                {data.map((parent) => (
                  <tr key={parent.id} className="relative h-[70px] bg-card">
                    <th scope="row" className="px-[18px] py-3 font-bold">
                      {parent.name}
                    </th>
                    <td className="max-w-[220px] break-words px-[18px] py-3">
                      {parent.students.length > 0 ? (
                        <ul className="space-y-1">
                          {parent.students.map((student) => (
                            <li key={student.id}>{student.name}</li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-[18px] py-3">
                      {parent.phoneNumber}
                    </td>
                    <td className="max-w-[250px] break-words px-[18px] py-3">
                      {parent.contactEmail}
                    </td>
                    <td className="px-[18px] py-3">
                      <ParentStatusBadge status={parent.status} />
                    </td>
                    <td className="px-3 py-3">
                      <TableRowActions
                        label={parent.name}
                        actions={[
                          {
                            label: 'Lihat detail',
                            icon: Eye,
                            to: `/parents/${parent.id}`,
                          },
                          {
                            label: 'Ubah',
                            icon: Pencil,
                            onSelect: () => setDialog({ kind: 'edit', parent }),
                          },
                          {
                            label:
                              parent.status === 'active'
                                ? 'Nonaktifkan'
                                : 'Aktifkan',
                            icon:
                              parent.status === 'active'
                                ? UserRoundX
                                : UserCheck,
                            tone:
                              parent.status === 'active' ? 'danger' : 'success',
                            onSelect: () =>
                              setDialog({ kind: 'status', parent }),
                          },
                          {
                            label: 'Hapus',
                            icon: Trash2,
                            tone: 'danger',
                            onSelect: () => setDeleting(parent),
                          },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {parents.isSuccess && data.length === 0 ? (
          <TableEmptyState
            icon={Users}
            title="Data orang tua tidak ditemukan"
            description={
              filters.search || filters.status
                ? 'Coba ubah pencarian atau filter status.'
                : 'Tambahkan profil orang tua untuk menghubungkannya dengan siswa.'
            }
          />
        ) : null}
        {meta && data.length > 0 ? (
          <TablePagination
            meta={meta}
            itemLabel="orang tua"
            ariaLabel="Halaman orang tua"
            onPageChange={(page) =>
              setFilters((current) => ({ ...current, page }))
            }
          />
        ) : null}
      </Card>
      {dialog?.kind === 'edit' ? (
        <ParentFormDialog
          parent={dialog.parent}
          onClose={() => setDialog(null)}
          onSaved={handleSaved}
        />
      ) : null}
      {dialog?.kind === 'status' ? (
        <ParentStatusDialog
          parent={dialog.parent}
          onClose={() => setDialog(null)}
          onSaved={handleSaved}
        />
      ) : null}
      {deleting ? (
        <DeleteRecordDialog
          title={`Hapus orang tua “${deleting.name}”?`}
          description="Profil akan diarsipkan dan akses akun portal yang tertaut akan dinonaktifkan."
          returnFocusSelector="#parents-title"
          onConfirm={() => deleteMutation.mutateAsync(deleting.id)}
          onDismiss={() => setDeleting(null)}
          onDeleted={() => {
            setDeleting(null)
            setNotice('Data orang tua berhasil diarsipkan.')
            if (parents.data?.data.length === 1 && filters.page > 1) {
              setFilters((current) => ({ ...current, page: current.page - 1 }))
            }
          }}
        />
      ) : null}
      <Outlet
        context={(count: number) => {
          setFilters((current) => ({ ...current, page: 1 }))
          setNotice(`${count} profil orang tua berhasil ditambahkan.`)
        }}
      />
    </div>
  )
}
