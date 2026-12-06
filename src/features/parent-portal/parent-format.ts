import { billingToday } from '@/features/invoices/invoice-format'
import { ApiError } from '@/services/api-client'

export function parentError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404)
      return 'Data tidak ditemukan atau akses Anda sudah berubah.'
    if (error.status === 403) return 'Anda tidak memiliki akses ke halaman ini.'
    if (error.status === 400 || error.status === 409 || error.status === 413)
      return error.message
  }
  return 'Data belum dapat dimuat. Periksa koneksi lalu coba lagi.'
}

export function getParentReportPeriod(value: string | null) {
  return value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
    ? value
    : billingToday().slice(0, 7)
}
