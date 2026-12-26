import type {
  EntityStatus,
  StudentPrimaryParent,
} from '@/features/students/api/students-api'
import { apiRequest } from '@/services/api-client'

export const parentsQueryKey = ['parents'] as const

export type ParentInput = {
  name: string
  phoneNumber: string
  contactEmail: string
  status: EntityStatus
}

export type ParentSaveInput = ParentInput & { studentIds?: string[] }

export type Parent = ParentInput & {
  id: string
  tenantId: string
  userId: string | null
  createdAt: string
  updatedAt: string
}

export type LinkedParentStudent = {
  id: string
  studentCode: string
  name: string
  status: EntityStatus
  relationship: StudentPrimaryParent['relationship']
  isPrimary: boolean
  accessStatus: EntityStatus
}

export type ParentChild = Pick<LinkedParentStudent, 'id' | 'name'>

export type ParentWithStudents = Parent & {
  students: ParentChild[]
}

export type PageFilters = { page: number; limit: number }

export type ParentFilters = PageFilters & {
  search?: string
  status?: EntityStatus
}

type Page<T> = {
  data: T[]
  meta: PageFilters & { total: number; totalPages: number }
}

export function getParents(filters: ParentFilters, signal?: AbortSignal) {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: String(filters.limit),
  })
  if (filters.search) params.set('search', filters.search)
  if (filters.status) params.set('status', filters.status)

  return apiRequest<Page<ParentWithStudents>>(`/parents?${params}`, { signal })
}

export function getParent(id: string, signal?: AbortSignal) {
  return apiRequest<ParentWithStudents>(`/parents/${encodeURIComponent(id)}`, {
    signal,
  })
}

export function getLinkedStudents(
  id: string,
  filters: PageFilters,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: String(filters.limit),
  })
  return apiRequest<Page<LinkedParentStudent>>(
    `/parents/${encodeURIComponent(id)}/students?${params}`,
    { signal },
  )
}

export function createParent(input: ParentSaveInput) {
  return apiRequest<Parent>('/parents', { method: 'POST', body: input })
}

export function updateParent(id: string, input: Partial<ParentSaveInput>) {
  return apiRequest<Parent>(`/parents/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: input,
  })
}

export function createParentAccount(
  id: string,
  input: { email: string; password: string },
) {
  return apiRequest<unknown>(`/parents/${encodeURIComponent(id)}/account`, {
    method: 'POST',
    body: input,
  })
}
