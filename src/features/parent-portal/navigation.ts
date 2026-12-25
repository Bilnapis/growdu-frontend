import { CalendarDays, FileText, ReceiptText } from 'lucide-react'

export const parentProfilePath = '/parent/profile'
export const parentChildrenPath = `${parentProfilePath}/children`

export const parentMenus = [
  {
    category: 'schedule',
    label: 'Jadwal',
    icon: CalendarDays,
    to: '/parent/sessions',
  },
  {
    category: 'invoices',
    label: 'Invoice SPP',
    icon: ReceiptText,
    to: '/parent/invoices',
  },
  {
    category: 'reports',
    label: 'Laporan',
    icon: FileText,
    to: '/parent/reports',
  },
] as const

export const parentPageHeaders = [
  {
    path: '/parent/sessions',
    filterKind: 'schedule',
    title: 'Jadwal Belajar',
    backTo: '/parent/dashboard',
  },
  {
    path: '/parent/sessions/:id',
    title: 'Detail Jadwal',
    backTo: '/parent/sessions',
  },
  {
    path: '/parent/invoices',
    filterKind: 'invoices',
    title: 'Invoice SPP',
    backTo: '/parent/dashboard',
  },
  {
    path: '/parent/invoices/:id',
    title: 'Detail Invoice SPP',
    backTo: '/parent/invoices',
  },
  {
    path: '/parent/reports',
    filterKind: 'reports',
    title: 'Laporan Belajar',
    backTo: '/parent/dashboard',
  },
  {
    path: '/parent/reports/:studentId/:groupId',
    title: 'Laporan Perkembangan Belajar',
    backTo: '/parent/reports',
  },
] as const
