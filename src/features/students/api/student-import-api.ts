import { apiRequest } from '@/services/api-client'
import type { EntityStatus, StudentGender } from './students-api'

const importPath = '/students/import'

export type StudentImportIssue = {
  row: number
  column: string | null
  message: string
}

type StudentImportSample = {
  row: number
  name: string
  gender: StudentGender
  school: string
  educationLevel: string
  address: string
  phoneNumber: string | null
  status: EntityStatus
}

export type StudentImportPreview = {
  totalCount: number
  validCount: number
  invalidCount: number
  sample: StudentImportSample[]
  rows?: StudentImportSample[]
  issues: StudentImportIssue[]
}

export function downloadStudentImportTemplate(tenantId: string) {
  return apiRequest<Blob>(`${importPath}/template`, {
    headers: { 'X-Tenant-Id': tenantId },
    responseType: 'blob',
  })
}

export function previewStudentImport(tenantId: string, file: File) {
  return uploadStudentWorkbook<StudentImportPreview>(
    `${importPath}/preview`,
    tenantId,
    file,
  )
}

export function saveStudentImport(tenantId: string, file: File) {
  return uploadStudentWorkbook<{ importedCount: number }>(
    importPath,
    tenantId,
    file,
  )
}

function uploadStudentWorkbook<T>(path: string, tenantId: string, file: File) {
  const body = new FormData()
  body.append('file', file)
  return apiRequest<T>(path, {
    method: 'POST',
    headers: { 'X-Tenant-Id': tenantId },
    body,
  })
}

export function getStudentImportIssues(details: unknown): StudentImportIssue[] {
  if (typeof details !== 'object' || details === null || !('issues' in details))
    return []
  return Array.isArray(details.issues)
    ? details.issues.filter(isStudentImportIssue)
    : []
}

function isStudentImportIssue(issue: unknown): issue is StudentImportIssue {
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
