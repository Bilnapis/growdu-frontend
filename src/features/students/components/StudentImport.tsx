import type { StudentImportRow } from '../api/student-import-api'
import { useStudentImport } from '../hooks/use-student-import'
import { WorkbookImportDialog } from '@/features/workbook-import/WorkbookImportDialog'
import type { WorkbookImportPreview } from '@/features/workbook-import/use-workbook-import'
import { WorkbookPreview } from '@/features/workbook-import/WorkbookPreview'

type StudentImportProps = {
  userId: string
  tenantId: string
  onClose: () => void
  onImported: (count: number) => void
}

export function StudentImport(props: StudentImportProps) {
  const mutations = useStudentImport(props.tenantId)
  return (
    <WorkbookImportDialog
      {...props}
      title="Impor Siswa dari Excel"
      recordLabel="siswa"
      saveLabel="Simpan Siswa"
      templateFileName="template-siswa.xlsx"
      recordsPageLabel="Data Siswa"
      mutations={mutations}
      renderPreview={(preview, key) => (
        <ImportPreview key={key} preview={preview} />
      )}
    />
  )
}

function ImportPreview({
  preview,
}: {
  preview: WorkbookImportPreview<StudentImportRow>
}) {
  return (
    <WorkbookPreview preview={preview} recordLabel="siswa">
      {(rows, headingId) => (
        <>
          <ul
            aria-labelledby={headingId}
            className="divide-y divide-border sm:hidden"
          >
            {rows.map((student) => (
              <li
                key={student.row}
                className="space-y-1 px-3 py-2 [overflow-wrap:anywhere]"
              >
                <p className="text-xs text-muted-foreground">
                  Baris {student.row}
                </p>
                <p className="font-semibold">{student.name}</p>
                <p>
                  {student.school} · {student.educationLevel}
                </p>
                <p className="text-muted-foreground">
                  {student.gender === 'female' ? 'Perempuan' : 'Laki-laki'} ·{' '}
                  {student.status === 'active' ? 'Aktif' : 'Nonaktif'}
                </p>
                <dl className="pt-1">
                  <dt className="text-xs text-muted-foreground">Alamat</dt>
                  <dd className="whitespace-pre-line">
                    {student.address ?? '—'}
                  </dd>
                  <dt className="mt-1 text-xs text-muted-foreground">
                    Nomor HP
                  </dt>
                  <dd>{student.phoneNumber ?? '—'}</dd>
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
              className="w-full min-w-[980px] table-fixed text-left"
            >
              <colgroup>
                <col className="w-[60px]" />
                <col className="w-[184px]" />
                <col className="w-[118px]" />
                <col />
                <col className="w-[114px]" />
                <col className="w-[200px]" />
                <col className="w-[128px]" />
                <col className="w-[82px]" />
              </colgroup>
              <thead>
                <tr className="border-b border-border">
                  {[
                    'Baris',
                    'Nama',
                    'Jenis Kelamin',
                    'Sekolah',
                    'Kelas',
                    'Alamat',
                    'Nomor HP',
                    'Status',
                  ].map((label) => (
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
                {rows.map((student) => (
                  <tr
                    key={student.row}
                    className="border-b border-border last:border-0"
                  >
                    <td className="px-3 py-2">{student.row}</td>
                    <td className="px-3 py-2 [overflow-wrap:anywhere]">
                      {student.name}
                    </td>
                    <td className="px-3 py-2">
                      {student.gender === 'female' ? 'Perempuan' : 'Laki-laki'}
                    </td>
                    <td className="px-3 py-2 [overflow-wrap:anywhere]">
                      {student.school}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">
                      {student.educationLevel}
                    </td>
                    <td className="whitespace-pre-line px-3 py-2 [overflow-wrap:anywhere]">
                      {student.address ?? '—'}
                    </td>
                    <td className="px-3 py-2 [overflow-wrap:anywhere]">
                      {student.phoneNumber ?? '—'}
                    </td>
                    <td className="px-3 py-2">
                      {student.status === 'active' ? 'Aktif' : 'Nonaktif'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </WorkbookPreview>
  )
}
