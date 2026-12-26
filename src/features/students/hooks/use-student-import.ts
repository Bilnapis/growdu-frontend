import { useMutation, useQueryClient } from '@tanstack/react-query'

import {
  downloadStudentImportTemplate,
  previewStudentImport,
  saveStudentImport,
} from '../api/student-import-api'
import { studentsQueryKey } from './use-students'

export function useStudentImport(tenantId: string) {
  const queryClient = useQueryClient()
  const download = useMutation({
    mutationFn: () => downloadStudentImportTemplate(tenantId),
    gcTime: 0,
  })
  const preview = useMutation({
    mutationFn: (file: File) => previewStudentImport(tenantId, file),
    gcTime: 0,
  })
  const save = useMutation({
    mutationFn: (file: File) => saveStudentImport(tenantId, file),
    gcTime: 0,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: studentsQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['study-group-options'] }),
        queryClient.invalidateQueries({
          queryKey: ['invoices', tenantId, 'student-options'],
        }),
      ])
    },
  })

  return { download, preview, save }
}
