import { useQueryClient } from '@tanstack/react-query'

import { useWorkbookImport } from '@/features/workbook-import/use-workbook-import'
import type { StudentImportRow } from '../api/student-import-api'
import { studentsQueryKey } from './use-students'

export function useStudentImport(tenantId: string) {
  const queryClient = useQueryClient()
  return useWorkbookImport<StudentImportRow>('/students/import', tenantId, () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: studentsQueryKey }),
      queryClient.invalidateQueries({ queryKey: ['study-group-options'] }),
      queryClient.invalidateQueries({
        queryKey: ['invoices', tenantId, 'student-options'],
      }),
    ]),
  )
}
