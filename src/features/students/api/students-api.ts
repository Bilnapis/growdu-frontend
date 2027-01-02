import { apiRequest } from '@/services/api-client'

export type EntityStatus = 'active' | 'inactive'
export type StudentGender = 'male' | 'female'

export type StudentRegistrationInput = {
  studyGroupId?: string
  monthlyFee?: number | null
  name: string
  gender: StudentGender
  educationLevel: string
  school: string
  phoneNumber?: string
  address: string
  status: EntityStatus
  relationship: 'guardian'
  parentSource: 'existing'
  parentId: string
}

export type Student = {
  id: string
  tenantId: string
  studentCode: string
  name: string
  gender: StudentGender
  educationLevel: string
  school: string
  phoneNumber: string | null
  address: string
  status: EntityStatus
  createdAt: string
  administrativeStatus: EntityStatus
  billingBlocked: boolean
  updatedAt: string
}

export type StudentPrimaryParent = {
  parentId: string
  parentName: string
  parentPhoneNumber: string
  parentContactEmail: string
  relationship: 'father' | 'mother' | 'guardian'
  isPrimary: boolean
  accessStatus: EntityStatus
}

export type StudentListItem = Student & {
  primaryParent: StudentPrimaryParent | null
}

export type StudentStudyGroup = { id: string; name: string }

export type StudentsFilters = {
  page: number
  limit: number
  search?: string
  status?: EntityStatus
  educationStage?: 'SD' | 'SMP' | 'SMA'
}

export type StudentUpdateInput = {
  name?: string
  gender?: StudentGender
  educationLevel?: string
  school?: string
  phoneNumber?: string | null
  address?: string
  status?: EntityStatus
}

export type StudentRegistrationUpdateInput = StudentUpdateInput & {
  monthlyFee?: number | null
  parentId?: string
}

type PaginatedStudentsResponse = {
  data: StudentListItem[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export type StudentsSummary = {
  active: number
  previousMonthActive: number | null
  inactive: number
  missingParentContact: number
  withoutGroup: number
}

export function createStudentRegistration(input: StudentRegistrationInput) {
  return apiRequest<{ student: Student; parentId: string }>(
    '/students/registrations',
    {
      method: 'POST',
      body: input,
    },
  )
}

export function getStudents(filters: StudentsFilters, signal?: AbortSignal) {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: String(filters.limit),
  })
  if (filters.search) params.set('search', filters.search)
  if (filters.status) params.set('status', filters.status)
  if (filters.educationStage) {
    params.set('educationStage', filters.educationStage)
  }

  return apiRequest<PaginatedStudentsResponse>(
    `/students?${params.toString()}`,
    { signal },
  )
}

export function getStudentsSummary(signal?: AbortSignal) {
  return apiRequest<StudentsSummary>('/students/summary', { signal })
}

export function getStudent(id: string, signal?: AbortSignal) {
  return apiRequest<Student>(`/students/${encodeURIComponent(id)}`, { signal })
}

export function getStudentParents(id: string, signal?: AbortSignal) {
  return apiRequest<StudentPrimaryParent[]>(
    `/students/${encodeURIComponent(id)}/parents`,
    { signal },
  )
}

export function getStudentStudyGroups(id: string, signal?: AbortSignal) {
  return apiRequest<StudentStudyGroup[]>(
    `/students/${encodeURIComponent(id)}/study-groups`,
    { signal },
  )
}

export function updateStudent(id: string, input: StudentUpdateInput) {
  return apiRequest<Student>(`/students/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: input,
  })
}

export function updateStudentRegistration(
  id: string,
  input: StudentRegistrationUpdateInput,
) {
  return apiRequest<{ student: Student; parentId: string | null }>(
    `/students/${encodeURIComponent(id)}/registration`,
    {
      method: 'PATCH',
      body: input,
    },
  )
}

export function deleteStudent(id: string) {
  return apiRequest<void>(`/students/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}
