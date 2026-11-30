import { CalendarDays, FileText, Plus, UsersRound } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { TutorPageHeader } from '@/components/TutorPageHeader'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { DebouncedSearchInput } from '@/components/ui/debounced-search-input'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { TablePagination } from '@/components/ui/table-pagination'
import type { ReportGroup } from './api'
import { isReportStatus, monthLabel, validPeriod } from './format'
import { useReportGroups } from './hooks'
import { ReportBadge, ReportError } from './ReportShared'

export function TutorReportManagement() {
  const [params, setParams] = useSearchParams()
  const period = validPeriod(params.get('period'))
  const rawStatus = params.get('status')
  const parsedPage = Number(params.get('page'))
  const page =
    Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1
  const list = useReportGroups({
    period,
    page,
    limit: 12,
    search: params.get('search') || undefined,
    status: isReportStatus(rawStatus) ? rawStatus : undefined,
  })

  function filter(key: string, value: string) {
    setParams((current) => {
      const next = new URLSearchParams(current)
      if (value) next.set(key, value)
      else next.delete(key)
      next.set('page', '1')
      return next
    })
  }

  return (
    <main className="min-h-dvh bg-background pb-6 text-foreground">
      <div className="mx-auto w-full max-w-[390px]">
        <TutorPageHeader title="Laporan Kelompok" />
        <div className="space-y-[18px] px-4 pt-[18px]">
          <div className="flex justify-end">
            <Button asChild size="sm">
              <Link to={'/tutor/reports/new?period=' + period}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Buat laporan
              </Link>
            </Button>
          </div>

          <div className="grid gap-3 min-[360px]:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="tutor-reports-period" className="text-xs">
                Periode
              </Label>
              <Input
                id="tutor-reports-period"
                type="month"
                min="2000-01"
                max="2099-12"
                className="min-w-0 text-xs"
                value={period}
                onChange={(event) => {
                  if (event.target.value) filter('period', event.target.value)
                }}
              />
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="tutor-reports-status" className="text-xs">
                Status laporan
              </Label>
              <Select
                id="tutor-reports-status"
                className="text-xs"
                value={isReportStatus(rawStatus) ? rawStatus : ''}
                onChange={(event) => filter('status', event.target.value)}
              >
                <option value="">Semua status</option>
                <option value="unfilled">Belum diisi</option>
                <option value="draft">Draft</option>
                <option value="partially_published">Terbit sebagian</option>
                <option value="published">Terbit</option>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="tutor-reports-search" className="sr-only">
              Cari kelompok atau tentor
            </Label>
            <DebouncedSearchInput
              id="tutor-reports-search"
              placeholder="Cari kelompok atau tentor..."
              className="text-xs font-normal"
              value={params.get('search') ?? ''}
              maxLength={100}
              onSearch={(search) => filter('search', search)}
            />
          </div>

          <section
            className="grid gap-[18px]"
            aria-label={'Daftar laporan kelompok ' + monthLabel(period)}
            aria-busy={list.isPending}
          >
            {list.isPending ? (
              <div role="status" className="space-y-[18px]">
                <span className="sr-only">Memuat daftar laporan...</span>
                {[0, 1, 2].map((item) => (
                  <div
                    key={item}
                    className="h-56 animate-pulse rounded-xl bg-card motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ))}
              </div>
            ) : null}
            {list.isError ? (
              <ReportError
                error={list.error}
                retry={() => void list.refetch()}
              />
            ) : null}
            {list.data?.data.map((group) => (
              <TutorReportCard key={group.id} group={group} />
            ))}
            {list.isSuccess && list.data.data.length === 0 ? (
              <Card className="p-5 text-center">
                <FileText
                  className="mx-auto h-6 w-6 text-muted-foreground"
                  aria-hidden="true"
                />
                <h2 className="mt-3 text-sm font-bold">
                  Belum ada laporan kelompok
                </h2>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Periksa filter dan periode. Kelompok muncul setelah Anda
                  memiliki sesi belajar pada bulan tersebut.
                </p>
              </Card>
            ) : null}
          </section>
          {list.data && list.data.data.length > 0 ? (
            <TablePagination
              meta={list.data.meta}
              itemLabel="kelompok"
              ariaLabel="Halaman laporan"
              onPageChange={(value) => {
                setParams((current) => {
                  const next = new URLSearchParams(current)
                  next.set('page', String(value))
                  return next
                })
              }}
            />
          ) : null}
        </div>
      </div>
    </main>
  )
}

function TutorReportCard({ group }: { group: ReportGroup }) {
  return (
    <article className="min-w-0 rounded-xl bg-card p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-36">
          <h2 className="break-words text-sm font-bold">{group.name}</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {monthLabel(group.period)}
          </p>
        </div>
        <ReportBadge status={group.status} />
      </div>
      <div className="my-3.5 border-t" />
      <div className="grid gap-3 text-xs">
        <p className="flex items-center gap-2">
          <CalendarDays
            className="h-[18px] w-[18px] shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          {group.sessionCount} pertemuan · {group.studentCount} siswa
        </p>
        <div className="flex items-start gap-2">
          <UsersRound
            className="h-[18px] w-[18px] shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="break-words font-semibold">{group.tutorNames}</p>
            <p className="mt-1 text-muted-foreground">
              {group.published}/{group.required} tentor terbit
            </p>
          </div>
        </div>
      </div>
      <Button asChild size="sm" className="mt-4 w-full">
        <Link
          to={'/tutor/reports/' + group.id + '?period=' + group.period}
          aria-label={'Lihat laporan ' + group.name}
        >
          Lihat detail laporan
        </Link>
      </Button>
    </article>
  )
}
