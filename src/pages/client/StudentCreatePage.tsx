import { Upload } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { StudentCreateForm } from '@/features/students/components/StudentCreateForm'
import { StudentImport } from '@/features/students/components/StudentImport'
import { useStudentManagementAccess } from '@/features/students/hooks/use-students'

export function StudentCreatePage() {
  const navigate = useNavigate()
  const onImported = useOutletContext<(count: number) => void>()
  const [importOpen, setImportOpen] = useState(false)
  const access = useStudentManagementAccess()
  const close = () => void navigate('/students', { replace: true })

  if (!access) return null

  const { userId, tenantId, canSelectInitialGroup } = access

  const importButton = (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="shrink-0 px-2.5 text-xs sm:px-3 sm:text-sm"
      aria-label="Impor Excel"
      aria-haspopup="dialog"
      onClick={(event) => {
        event.currentTarget.focus()
        setImportOpen(true)
      }}
    >
      <Upload className="h-4 w-4" aria-hidden="true" />
      Import Excel
    </Button>
  )

  return (
    <>
      <StudentCreateForm
        onClose={close}
        headerActions={importButton}
        canSelectInitialGroup={canSelectInitialGroup}
      />
      {importOpen ? (
        <StudentImport
          key={`${userId}:${tenantId}`}
          userId={userId}
          tenantId={tenantId}
          onClose={() => setImportOpen(false)}
          onImported={(count) => {
            onImported(count)
            close()
          }}
        />
      ) : null}
    </>
  )
}
