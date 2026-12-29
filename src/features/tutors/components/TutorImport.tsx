import { useQueryClient } from '@tanstack/react-query'

import { formatCurrencyValue } from '@/components/ui/currency-input'
import { WorkbookImportDialog } from '@/features/workbook-import/WorkbookImportDialog'
import { WorkbookPreview } from '@/features/workbook-import/WorkbookPreview'
import { useWorkbookImport } from '@/features/workbook-import/use-workbook-import'
import type { TutorStatus } from '../api/tutors-api'
import { tutorsQueryKey } from '../hooks/use-tutors'

type TutorImportRow = {
  row: number
  name: string
  phoneNumber: string
  email: string
  sessionRate: string
  status: TutorStatus
}

const columns = [
  { label: 'Nama Lengkap', value: ({ name }: TutorImportRow) => name },
  {
    label: 'Nomor HP',
    value: ({ phoneNumber }: TutorImportRow) => phoneNumber,
  },
  { label: 'Email', value: ({ email }: TutorImportRow) => email },
  {
    label: 'Tarif per Sesi',
    value: ({ sessionRate }: TutorImportRow) =>
      `Rp ${formatCurrencyValue(sessionRate, true)}`,
  },
  {
    label: 'Status',
    value: ({ status }: TutorImportRow) =>
      status === 'active' ? 'Aktif' : 'Nonaktif',
  },
]

export function TutorImport(props: {
  userId: string
  tenantId: string
  onClose: () => void
  onImported: (count: number) => void
}) {
  const queryClient = useQueryClient()
  const mutations = useWorkbookImport<TutorImportRow>(
    '/tutors/import',
    props.tenantId,
    async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: tutorsQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['payroll'] }),
      ])
    },
  )

  return (
    <WorkbookImportDialog
      {...props}
      title="Impor Tentor dari Excel"
      description="Unduh template dan periksa file sebelum menyimpan. Buat akun portal melalui Ubah Data Tentor setelah impor."
      recordLabel="tentor"
      saveLabel="Simpan Tentor"
      templateFileName="template-tentor.xlsx"
      recordsPageLabel="Data Tentor"
      mutations={mutations}
      renderPreview={(preview, key) => (
        <WorkbookPreview key={key} preview={preview} recordLabel="tentor">
          {(rows, headingId) => (
            <TutorPreviewRows rows={rows} headingId={headingId} />
          )}
        </WorkbookPreview>
      )}
    />
  )
}

function TutorPreviewRows({
  rows,
  headingId,
}: {
  rows: TutorImportRow[]
  headingId: string
}) {
  return (
    <>
      <ul
        aria-labelledby={headingId}
        className="divide-y divide-border sm:hidden"
      >
        {rows.map((row) => (
          <li
            key={row.row}
            className="space-y-1 px-3 py-2 [overflow-wrap:anywhere]"
          >
            <p className="text-xs text-muted-foreground">Baris {row.row}</p>
            <dl className="grid gap-1">
              {columns.map(({ label, value }) => (
                <div key={label}>
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd>{value(row)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      <div
        className="hidden overflow-x-auto sm:block"
        role="region"
        aria-labelledby={headingId}
        tabIndex={0}
      >
        <table
          aria-labelledby={headingId}
          className="w-full min-w-[720px] table-fixed text-left"
        >
          <colgroup>
            <col className="w-16" />
            <col />
            <col className="w-32" />
            <col />
            <col className="w-32" />
            <col className="w-[88px]" />
          </colgroup>
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="px-3 py-2">
                Baris
              </th>
              {columns.map(({ label }) => (
                <th key={label} scope="col" className="px-3 py-2">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.row}
                className="border-b border-border last:border-0"
              >
                <td className="px-3 py-2 align-top tabular-nums">{row.row}</td>
                {columns.map(({ label, value }) => (
                  <td
                    key={label}
                    className="px-3 py-2 align-top [overflow-wrap:anywhere]"
                  >
                    {value(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
