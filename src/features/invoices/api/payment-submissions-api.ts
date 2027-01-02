import { apiRequest } from '@/services/api-client'
import type { BankAccount } from './invoices-api'

export type SubmissionStatus = 'pending' | 'approved' | 'rejected' | 'cancelled'
export type PaymentSubmission = {
  id: string
  invoiceId: string
  invoiceNumber: string
  studentId: string
  studentName: string
  amount: number
  paidAt: string
  bankAccount: BankAccount | null
  reference: string | null
  note: string | null
  proofName: string
  status: SubmissionStatus
  reason: string | null
  reviewedAt: string | null
  createdAt: string
}
export type SubmissionPage = {
  data: PaymentSubmission[]
  meta: { page: number; limit: number; total: number; totalPages: number }
}
export const submissionLabels: Record<SubmissionStatus, string> = {
  pending: 'Sedang Diverifikasi',
  approved: 'Disetujui',
  rejected: 'Ditolak',
  cancelled: 'Dibatalkan otomatis',
}
export const getInvoiceSubmissions = (
  id: string,
  page: number,
  signal?: AbortSignal,
) =>
  apiRequest<SubmissionPage>(
    `/invoices/${encodeURIComponent(id)}/payment-submissions?page=${page}&limit=10`,
    { signal },
  )
export const getSubmissionProof = (
  id: string,
  submissionId: string,
  signal?: AbortSignal,
) =>
  apiRequest<Blob>(
    `/invoices/${id}/payment-submissions/${submissionId}/proof`,
    {
      responseType: 'blob',
      signal,
    },
  )
export const reviewSubmission = (
  id: string,
  submissionId: string,
  decision: 'approvals' | 'rejections',
  reason?: string,
) =>
  apiRequest<PaymentSubmission>(
    `/invoices/${id}/payment-submissions/${submissionId}/${decision}`,
    { method: 'POST', ...(reason ? { body: { reason } } : {}) },
  )
