import { TableEmptyState } from '@/components/ui/table-empty-state'
import { useEffect, useState } from 'react'
import {
  CalendarDays,
  DoorOpen,
  Eye,
  Pencil,
  Trash2,
  Users,
  Wrench,
} from 'lucide-react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { TableRowActions } from '@/components/ui/table-row-actions'
import { Select } from '@/components/ui/select'
import { AddButton } from '@/components/ui/add-button'
import { DebouncedSearchInput } from '@/components/ui/debounced-search-input'
import { TableSkeletonRows } from '@/components/ui/table-skeleton-rows'
import { TablePagination } from '@/components/ui/table-pagination'
import { Label } from '@/components/ui/label'
import { SummaryCard, SummaryCardGrid } from '@/components/ui/summary-card'
import type { RoomListItem, RoomStatus } from '@/features/rooms/api/rooms-api'
import { useRooms, useRoomsSummary } from '@/features/rooms/hooks/use-rooms'
import { ApiError } from '@/services/api-client'
import { RoomActionDialog, RoomDeleteDialog } from './RoomActionDialog'

const PAGE_SIZE = 5

export function RoomManagement() {
  const navigate = useNavigate()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const [action, setAction] = useState<{
    room: RoomListItem
    type: 'status' | 'delete'
  } | null>(null)
  const [flash, setFlash] = useState(() => {
    const state = location.state as { roomFlash?: unknown } | null
    return typeof state?.roomFlash === 'string' ? state.roomFlash : null
  })
  const page = positiveInteger(params.get('page'))
  const status = parseStatus(params.get('status'))
  const search = params.get('search')?.trim() || undefined
  const rooms = useRooms({
    page,
    limit: PAGE_SIZE,
    search,
    status,
  })
  const summary = useRoomsSummary()

  useEffect(() => {
    if (!location.state) return
    void navigate(`${location.pathname}${location.search}`, {
      replace: true,
      state: null,
    })
  }, [location.pathname, location.search, location.state, navigate])

  useEffect(() => {
    if (!params.has('capacity')) return
    const next = new URLSearchParams(params)
    next.delete('capacity')
    setParams(next, { replace: true })
  }, [params, setParams])

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(params)
    next.delete('capacity')
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setParams(next, { replace: key === 'search' })
  }

  const forbidden =
    rooms.error instanceof ApiError &&
    (rooms.error.status === 401 || rooms.error.status === 403)

  return (
    <div className="min-w-0 space-y-5">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1
            id="rooms-title"
            tabIndex={-1}
            className="text-[26px] font-bold leading-tight tracking-normal text-[var(--color-text)]"
          >
            Data Ruangan
          </h1>
          <p className="text-sm leading-[1.3] text-[var(--color-muted)]">
            Kelola ruangan kelas, kapasitas belajar, dan status ketersediaan
            jadwal.
          </p>
        </div>
        <AddButton onClick={() => void navigate('/rooms/new')}>
          Tambah Ruangan
        </AddButton>
      </header>

      {flash ? (
        <p
          role="status"
          className="rounded-lg border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-3 text-sm text-[var(--color-success)]"
        >
          {flash}
        </p>
      ) : null}

      <SummaryCardGrid
        label="Ringkasan ruangan"
        mobileColumns={2}
        isLoading={summary.isPending}
      >
        <SummaryCard
          icon={DoorOpen}
          label="Ruangan Aktif"
          value={summary.data ? `${summary.data.activeRooms}` : '—'}
          tone="success"
        />
        <SummaryCard
          icon={CalendarDays}
          label="Sesi Aktif Hari Ini"
          value={summary.data ? `${summary.data.sessionsToday}` : '—'}
          tone="primary"
        />
        <SummaryCard
          icon={Users}
          label="Total Kapasitas Siswa"
          value={summary.data ? `${summary.data.totalCapacity}` : '—'}
          tone="warning"
        />
        <SummaryCard
          icon={Wrench}
          label="Ruangan Nonaktif"
          value={summary.data ? `${summary.data.inactiveRooms}` : '—'}
          tone="muted"
        />
      </SummaryCardGrid>

      <section
        className="mt-5 min-h-[560px] rounded-lg border bg-card p-4 text-card-foreground shadow-none sm:p-[18px]"
        aria-busy={rooms.isPending}
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="min-w-0 flex-1">
            <Label htmlFor="room-search" className="sr-only">
              Cari ruangan
            </Label>
            <DebouncedSearchInput
              id="room-search"
              value={search}
              placeholder="Cari nama ruangan atau kode"
              onSearch={(value) => setFilter('search', value)}
            />
          </div>
          <div className="relative self-stretch md:self-auto">
            <Label htmlFor="room-status" className="sr-only">
              Filter status ruangan
            </Label>
            <Select
              id="room-status"
              className="h-10 min-w-28 text-[13px] font-semibold"
              value={status ?? ''}
              onChange={(event) => setFilter('status', event.target.value)}
            >
              <option value="">Status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </Select>
          </div>
        </div>

        {rooms.isError ? (
          <ErrorState
            forbidden={forbidden}
            onRetry={() => void rooms.refetch()}
          />
        ) : (
          <>
            <div
              className="mt-[14px] overflow-x-auto rounded-md border focus-visible:ring-2 focus-visible:ring-ring"
              role="region"
              aria-label="Tabel ruangan, geser untuk melihat semua kolom"
              tabIndex={0}
            >
              <table className="w-full min-w-[1080px] border-collapse text-left text-[13px]">
                <caption className="sr-only">Daftar ruangan bimbel</caption>
                <thead className="bg-slate-50 text-muted-foreground">
                  <tr className="h-11">
                    <th scope="col" className="px-[18px] font-bold">
                      Nama Ruangan
                    </th>
                    <th scope="col" className="px-[18px] font-bold">
                      Kode
                    </th>
                    <th scope="col" className="px-[18px] font-bold">
                      Kapasitas
                    </th>
                    <th scope="col" className="px-[18px] font-bold">
                      Kelompok Aktif
                    </th>
                    <th scope="col" className="px-[18px] font-bold">
                      Jadwal Hari Ini
                    </th>
                    <th scope="col" className="px-[18px] font-bold">
                      Status
                    </th>
                    <th scope="col" className="px-3 font-bold">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody
                  className="divide-y divide-slate-100"
                  aria-busy={rooms.isPending}
                >
                  {rooms.isPending ? (
                    <TableSkeletonRows
                      columns={7}
                      rows={PAGE_SIZE}
                      label="Memuat data ruangan..."
                    />
                  ) : null}
                  {rooms.data?.data.map((room) => (
                    <tr
                      key={room.id}
                      className="relative h-[70px] bg-card text-[13px] leading-[1.3] text-foreground"
                    >
                      <th
                        scope="row"
                        className="min-w-[135px] px-[18px] py-3 font-bold"
                      >
                        {room.name}
                      </th>
                      <td className="min-w-[100px] px-[18px] py-3 font-medium">
                        {room.code}
                      </td>
                      <td className="min-w-[100px] px-[18px] py-3 font-medium">
                        {room.capacity} Siswa
                      </td>
                      <td className="min-w-[120px] px-[18px] py-3 font-semibold">
                        {room.activeGroupCount} Kelompok
                      </td>
                      <td className="min-w-[180px] px-[18px] py-3 font-medium">
                        {todayLabel(room)}
                      </td>
                      <td className="px-[18px] py-3">
                        <RoomStatusBadge status={room.status} />
                      </td>
                      <td className="relative px-3 py-3">
                        <RoomActions
                          room={room}
                          onStatus={() => setAction({ room, type: 'status' })}
                          onDelete={() => setAction({ room, type: 'delete' })}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {rooms.data?.data.length === 0 ? (
              <EmptyState filtered={Boolean(search || status)} />
            ) : null}
            {rooms.data && rooms.data.data.length > 0 ? (
              <TablePagination
                meta={rooms.data.meta}
                itemLabel="ruangan"
                ariaLabel="Halaman ruangan"
                onPageChange={(nextPage) => {
                  const next = new URLSearchParams(params)
                  next.set('page', String(nextPage))
                  setParams(next)
                }}
              />
            ) : null}
          </>
        )}
      </section>

      {action?.type === 'status' ? (
        <RoomActionDialog room={action.room} onClose={() => setAction(null)} />
      ) : null}
      {action?.type === 'delete' ? (
        <RoomDeleteDialog
          room={action.room}
          returnFocusSelector="#rooms-title"
          onClose={() => setAction(null)}
          onDeleted={() => {
            setAction(null)
            setFlash('Data ruangan berhasil diarsipkan.')
            if (rooms.data?.data.length === 1 && page > 1) {
              const next = new URLSearchParams(params)
              next.set('page', String(page - 1))
              setParams(next, { replace: true })
            }
          }}
        />
      ) : null}
    </div>
  )
}

function RoomStatusBadge({ status }: { status: RoomStatus }) {
  const isActive = status === 'active'

  return (
    <span
      className={
        isActive
          ? 'inline-flex rounded-full bg-[var(--color-success-bg)] px-2.5 py-[5px] text-xs font-bold leading-[1.2] text-[var(--color-success)]'
          : 'inline-flex rounded-full bg-slate-100 px-2.5 py-[5px] text-xs font-bold leading-[1.2] text-muted-foreground'
      }
    >
      {isActive ? 'Aktif' : 'Nonaktif'}
    </span>
  )
}

function RoomActions({
  room,
  onStatus,
  onDelete,
}: {
  room: RoomListItem
  onStatus: () => void
  onDelete: () => void
}) {
  const isActive = room.status === 'active'

  return (
    <TableRowActions
      label={room.name}
      actions={[
        { label: 'Lihat detail', icon: Eye, to: `/rooms/${room.id}` },
        { label: 'Ubah', icon: Pencil, to: `/rooms/${room.id}/edit` },
        {
          label: isActive ? 'Nonaktifkan' : 'Aktifkan',
          icon: DoorOpen,
          tone: isActive ? 'danger' : 'success',
          onSelect: onStatus,
        },
        {
          label: 'Hapus',
          icon: Trash2,
          tone: 'danger',
          onSelect: onDelete,
        },
      ]}
    />
  )
}

function todayLabel(room: RoomListItem) {
  if (!room.todaySessionCount) return 'Tidak ada sesi'
  const range =
    room.todayStartTime && room.todayEndTime
      ? ` (${room.todayStartTime} - ${room.todayEndTime})`
      : ''
  return `${room.todaySessionCount} Sesi${range}`
}

function EmptyState({ filtered }: { filtered: boolean }) {
  return (
    <TableEmptyState
      icon={DoorOpen}
      title={filtered ? 'Ruangan tidak ditemukan' : 'Belum ada data ruangan'}
      description={
        filtered
          ? 'Ubah kata kunci atau filter untuk melihat data lain.'
          : 'Tambahkan ruangan kelas untuk digunakan saat membuat kelompok belajar.'
      }
    />
  )
}

function ErrorState({
  forbidden,
  onRetry,
}: {
  forbidden: boolean
  onRetry: () => void
}) {
  return (
    <div className="grid min-h-[320px] place-items-center py-10 text-center">
      <div>
        <h2 className="font-bold">
          {forbidden
            ? 'Anda tidak memiliki akses ke data ruangan.'
            : 'Data ruangan belum dapat dimuat.'}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {forbidden
            ? 'Hubungi owner bimbel bila akses ini diperlukan.'
            : 'Periksa koneksi lalu coba kembali.'}
        </p>
        {!forbidden ? (
          <Button className="mt-4" variant="outline" onClick={onRetry}>
            Coba lagi
          </Button>
        ) : null}
      </div>
    </div>
  )
}

function positiveInteger(value: string | null) {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? number : 1
}
function parseStatus(value: string | null): RoomStatus | undefined {
  return value === 'active' || value === 'inactive' ? value : undefined
}
