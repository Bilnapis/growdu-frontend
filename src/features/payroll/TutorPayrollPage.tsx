import { Link, useSearchParams } from 'react-router-dom'
import { BookOpen, CalendarDays, Wallet } from 'lucide-react'
import { TutorPageHeader } from '@/components/TutorPageHeader'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { TablePagination } from '@/components/ui/table-pagination'
import type { PayrollRow } from './api'
import { usePayrolls } from './hooks'
import { dateLabel, rangeLabel, rupiah } from './format'
import { PayrollError } from './PayrollShared'

export function TutorPayrollPage() {
  const [params, setParams] = useSearchParams()
  const list = usePayrolls(
    { page: Math.max(1, Number(params.get('page')) || 1), limit: 12 },
    true,
    true,
  )
  return (
    <main className="min-h-dvh bg-background pb-6 text-foreground">
      <div className="mx-auto w-full max-w-[390px]">
        <TutorPageHeader title="Slip Gaji" />
        <div className="space-y-[18px] px-4 pt-[18px]">
          <section
            className="grid gap-[18px]"
            aria-label="Daftar slip gaji"
            aria-busy={list.isPending}
          >
            {list.isPending ? (
              <div role="status" className="space-y-[18px]">
                <span className="sr-only">Memuat daftar slip gaji...</span>
                {[0, 1, 2].map((item) => (
                  <div
                    key={item}
                    className="h-64 animate-pulse rounded-xl bg-card motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ))}
              </div>
            ) : list.isError ? (
              <PayrollError
                error={list.error}
                retry={() => void list.refetch()}
              />
            ) : !list.data.data.length ? (
              <Card className="p-5 text-center">
                <Wallet
                  className="mx-auto h-6 w-6 text-muted-foreground"
                  aria-hidden="true"
                />
                <h2 className="mt-3 text-sm font-bold">Belum ada slip gaji</h2>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Slip gaji yang sudah dibayar akan muncul di sini.
                </p>
              </Card>
            ) : (
              list.data.data.map((payroll) => (
                <TutorPayrollCard key={payroll.id} payroll={payroll} />
              ))
            )}
          </section>
          {list.data && list.data.data.length > 0 ? (
            <TablePagination
              meta={list.data.meta}
              itemLabel="slip gaji"
              ariaLabel="Halaman slip gaji"
              onPageChange={(page) => setParams({ page: String(page) })}
            />
          ) : null}
        </div>
      </div>
    </main>
  )
}

function TutorPayrollCard({ payroll }: { payroll: PayrollRow }) {
  return (
    <article className="min-w-0 rounded-xl bg-card p-3.5">
      <h2 className="break-words text-sm font-bold">{payroll.number}</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        {rangeLabel(payroll)}
      </p>
      <div className="my-3.5 border-t" />
      <div className="grid gap-3 text-xs">
        <div className="flex items-start gap-2">
          <CalendarDays
            className="mt-0.5 h-[18px] w-[18px] shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-[10px] text-muted-foreground">Tanggal gaji</p>
            <p className="break-words font-semibold">
              {dateLabel(payroll.payDate)}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <BookOpen
            className="mt-0.5 h-[18px] w-[18px] shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-[10px] text-muted-foreground">Jumlah sesi</p>
            <p className="break-words font-semibold">
              {payroll.totalSessions} sesi
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <Wallet
            className="mt-0.5 h-[18px] w-[18px] shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-[10px] text-muted-foreground">Total gaji</p>
            <p className="break-words font-semibold">{rupiah(payroll.total)}</p>
          </div>
        </div>
      </div>
      <Button asChild size="sm" className="mt-4 w-full">
        <Link
          to={`/tutor/payroll/${payroll.id}`}
          aria-label={`Lihat slip gaji ${payroll.number}`}
        >
          Lihat Slip
        </Link>
      </Button>
    </article>
  )
}
