import { useState } from 'react'
import { Outlet } from 'react-router-dom'

import type { TutorStatus } from '@/features/tutors/api/tutors-api'
import { TutorManagement } from '@/features/tutors/components/TutorManagement'

type TutorsPageFilters = {
  page: number
  search?: string
  status?: TutorStatus
}

export function TutorsPage() {
  const [filters, setFilters] = useState<TutorsPageFilters>({ page: 1 })
  const [importedCount, setImportedCount] = useState<number | null>(null)

  function handleImported(count: number) {
    setImportedCount(count)
    setFilters((current) => ({ ...current, page: 1 }))
  }

  return (
    <>
      <TutorManagement
        filters={filters}
        onFiltersChange={setFilters}
        importedCount={importedCount}
      />
      <Outlet context={handleImported} />
    </>
  )
}
