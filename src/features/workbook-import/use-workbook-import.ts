import { useMutation } from '@tanstack/react-query'

import { apiRequest } from '@/services/api-client'

export type WorkbookImportIssue = {
  row: number
  column: string | null
  message: string
}

export type WorkbookImportPreview<Row> = {
  totalCount: number
  validCount: number
  invalidCount: number
  sample: Row[]
  rows?: Row[]
  issues: WorkbookImportIssue[]
}

export type WorkbookImportMutations<Row> = ReturnType<
  typeof useWorkbookImport<Row>
>

export function useWorkbookImport<Row>(
  path: string,
  tenantId: string,
  onSaved: () => Promise<unknown>,
) {
  const headers = { 'X-Tenant-Id': tenantId }

  function upload<T>(url: string, file: File) {
    const body = new FormData()
    body.append('file', file)
    return apiRequest<T>(url, { method: 'POST', headers, body })
  }

  const download = useMutation({
    mutationFn: () =>
      apiRequest<Blob>(`${path}/template`, { headers, responseType: 'blob' }),
    gcTime: 0,
    retry: false,
  })
  const preview = useMutation({
    mutationFn: (file: File) =>
      upload<WorkbookImportPreview<Row>>(`${path}/preview`, file),
    gcTime: 0,
    retry: false,
  })
  const save = useMutation({
    mutationFn: (file: File) => upload<{ importedCount: number }>(path, file),
    gcTime: 0,
    retry: false,
    onSuccess: onSaved,
  })

  return { download, preview, save }
}

export function getWorkbookImportIssues(
  details: unknown,
): WorkbookImportIssue[] {
  if (typeof details !== 'object' || details === null || !('issues' in details))
    return []
  return Array.isArray(details.issues)
    ? details.issues.filter(isWorkbookImportIssue)
    : []
}

function isWorkbookImportIssue(issue: unknown): issue is WorkbookImportIssue {
  return (
    typeof issue === 'object' &&
    issue !== null &&
    'row' in issue &&
    typeof issue.row === 'number' &&
    'column' in issue &&
    (typeof issue.column === 'string' || issue.column === null) &&
    'message' in issue &&
    typeof issue.message === 'string'
  )
}
