import { apiRequest } from '@/services/api-client'

export type SubmissionStatus = 'pending' | 'approved' | 'rejected' | 'cancelled'
export type PaymentSubmission = {
  id: string
  invoiceId: string
  invoiceNumber: string
  studentId: string
  studentName: string
  amount: number
  paidAt: string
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
  pending: 'Menunggu verifikasi',
  approved: 'Disetujui',
  rejected: 'Ditolak',
  cancelled: 'Dibatalkan otomatis',
}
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
