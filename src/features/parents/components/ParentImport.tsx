import { useQueryClient } from '@tanstack/react-query'

import { WorkbookImportDialog } from '@/features/workbook-import/WorkbookImportDialog'
import { WorkbookPreview } from '@/features/workbook-import/WorkbookPreview'
import { useWorkbookImport } from '@/features/workbook-import/use-workbook-import'
import { parentsQueryKey, type ParentInput } from '../api/parents-api'

type ParentImportRow = ParentInput & { row: number }

const columns = [
  { label: 'Nama Lengkap', value: ({ name }: ParentImportRow) => name },
  {
    label: 'Nomor HP',
    value: ({ phoneNumber }: ParentImportRow) => phoneNumber,
  },
  {
    label: 'Email Kontak',
    value: ({ contactEmail }: ParentImportRow) => contactEmail,
  },
  {
    label: 'Status',
    value: ({ status }: ParentImportRow) =>
      status === 'active' ? 'Aktif' : 'Nonaktif',
  },
]

export function ParentImport(props: {
  userId: string
  tenantId: string
  onClose: () => void
  onImported: (count: number) => void
}) {
  const queryClient = useQueryClient()
  const mutations = useWorkbookImport<ParentImportRow>(
    '/parents/import',
    props.tenantId,
    () => queryClient.invalidateQueries({ queryKey: parentsQueryKey }),
  )

  return (
    <WorkbookImportDialog
      {...props}
      title="Impor Orang Tua dari Excel"
      recordLabel="orang tua"
      saveLabel="Simpan Orang Tua"
      templateFileName="template-orang-tua.xlsx"
      recordsPageLabel="Data Orang Tua"
      mutations={mutations}
      renderPreview={(preview, key) => (
        <WorkbookPreview key={key} preview={preview} recordLabel="orang tua">
          {(rows, headingId) => (
            <ParentPreviewRows rows={rows} headingId={headingId} />
          )}
        </WorkbookPreview>
      )}
    />
  )
}

function ParentPreviewRows({
  rows,
  headingId,
}: {
  rows: ParentImportRow[]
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
          className="w-full min-w-[640px] table-fixed text-left"
        >
          <colgroup>
            <col className="w-16" />
            <col />
            <col className="w-36" />
            <col />
            <col className="w-[88px]" />
          </colgroup>
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="px-3 py-2">
                Baris
              </th>
              {columns.map(({ label }) => (
                <th
                  key={label}
                  scope="col"
                  className="whitespace-nowrap px-3 py-2"
                >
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
