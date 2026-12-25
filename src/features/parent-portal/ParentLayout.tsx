import { Outlet, matchPath, useLocation } from 'react-router-dom'
import { MobileDashboardHeader } from '@/components/MobileDashboardHeader'
import { TutorPageHeader } from '@/components/TutorPageHeader'
import { useParentChildren } from './api'
import { ParentQueryState } from './ParentShared'
import { parentPageHeaders } from './navigation'
import { ParentFilters } from './ParentFilters'

export function ParentLayout() {
  const location = useLocation()
  const listSearch =
    typeof location.state === 'string' && location.state.startsWith('?')
      ? location.state
      : ''
  const pageHeader = parentPageHeaders.find(({ path }) =>
    matchPath(path, location.pathname),
  )
  const filterKind =
    pageHeader && 'filterKind' in pageHeader ? pageHeader.filterKind : undefined
  const children = useParentChildren()
  return (
    <div className="mx-auto min-h-dvh w-full max-w-[390px] bg-background text-foreground">
      {pageHeader ? (
        <div className="sticky top-0 z-30 border-b bg-card">
          <div className="[&>header]:border-b-0">
            <TutorPageHeader
              title={pageHeader.title}
              action={
                filterKind ? (
                  <ParentFilters key={filterKind} kind={filterKind} />
                ) : undefined
              }
              backTo={
                pageHeader.backTo === '/parent/reports' ||
                pageHeader.backTo === '/parent/sessions'
                  ? `${pageHeader.backTo}${listSearch}`
                  : pageHeader.backTo
              }
              backLabel={
                pageHeader.backTo === '/parent/dashboard'
                  ? 'Kembali ke beranda'
                  : 'Kembali ke daftar'
              }
            />
          </div>
        </div>
      ) : (
        <MobileDashboardHeader audience="parent" />
      )}
      <main className="space-y-5 px-4 py-5">
        <ParentQueryState
          pending={children.isPending}
          error={children.error}
          retry={() => void children.refetch()}
        >
          {children.data?.length === 0 ? (
            <div className="rounded-xl border bg-card p-5">
              <h1 className="font-bold">Belum ada anak terhubung</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Hubungi admin bimbel untuk menghubungkan akun Anda dengan data
                anak.
              </p>
            </div>
          ) : (
            <Outlet />
          )}
        </ParentQueryState>
      </main>
    </div>
  )
}
