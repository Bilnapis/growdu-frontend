import { useQuery } from '@tanstack/react-query'
import { getStoredAuthUser } from '@/lib/auth-session'
import { apiRequest } from '@/services/api-client'
import type {
  BankAccount,
  BankAccountOption,
  InvoiceItem,
  InvoiceListItem,
} from '@/features/invoices/api/invoices-api'
import type { SubmissionStatus } from '@/features/invoices/api/payment-submissions-api'
import type { Student } from '@/features/students/api/students-api'
import type {
  ReportAttendance,
  ReportRevision,
} from '@/features/learning-reports/api'

export type Page<T> = {
  data: T[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}
export type ParentChild = {
  student: Student
  relationship: 'father' | 'mother' | 'guardian'
  isPrimary: boolean
  accessStatus: Student['status']
}
export type ParentSession = {
  id: string
  sessionDate: string
  startTime: string
  endTime: string
  studyGroupName: string
  subject: string | null
  tutorName: string
  roomName: string | null
  status: 'scheduled' | 'completed' | 'cancelled'
  children: { id: string; name: string; attendance: string | null }[]
}
export type ParentSessionDetail = ParentSession & {
  topic: string | null
  tutorNote: string | null
}
export type ParentInvoice = InvoiceListItem & {
  submissionStatus: SubmissionStatus | null
}
export type ParentInvoiceDetail = ParentInvoice & {
  tenantName: string
  studentCode: string
  bankAccount: BankAccount | null
  bankAccounts: BankAccountOption[]
  billingBlocked: boolean
  items: InvoiceItem[]
  payments: {
    id: string
    amount: number
    paidAt: string
    method: 'cash' | 'bank_transfer'
    bankAccount: BankAccount | null
    reference: string | null
    reversedAt: string | null
  }[]
}
export type ParentReport = {
  studentId: string
  studentName: string
  groupId: string
  groupName: string
  period: string
  published: number
  required: number
  status: 'published' | 'partially_published'
}
export type ParentReportDetail = ParentReport & {
  contributions: {
    tutorId: string
    published: ReportRevision
    attendance: ReportAttendance
  }[]
}
export type ParentFilters = Record<string, string | number | undefined>

export function queryString(filters: ParentFilters) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters))
    if (value !== undefined && value !== '') params.set(key, String(value))
  return params.toString()
}

export function parentResourceKey(user = getStoredAuthUser()) {
  return ['parent-portal', user?.id, user?.tenantId] as const
}

export function useParentResource<T>(
  path: string,
  filters: ParentFilters = {},
  enabled = true,
) {
  const user = getStoredAuthUser()
  const params = queryString(filters)
  const endpoint = path ? `/parents/me/${path}` : '/parents/me'
  return useQuery({
    queryKey: [...parentResourceKey(user), path, filters],
    queryFn: ({ signal }) =>
      apiRequest<T>(params ? `${endpoint}?${params}` : endpoint, { signal }),
    enabled: enabled && user?.role === 'parent',
    refetchOnWindowFocus: true,
  })
}

export const useParentChildren = () =>
  useParentResource<ParentChild[]>('students', { includeInactive: 'true' })
