import { Upload } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { StudentCreateForm } from '@/features/students/components/StudentCreateForm'
import { StudentImport } from '@/features/students/components/StudentImport'
import { useCurrentUser } from '@/hooks/use-current-user'
import { getStoredAuthUser } from '@/lib/auth-session'
import { hasMenuAccess } from '@/lib/menu-access'
import { getStoredSelectedTenantId } from '@/lib/tenant-session'

export function StudentCreatePage() {
  const navigate = useNavigate()
  const onImported = useOutletContext<(count: number) => void>()
  const [importOpen, setImportOpen] = useState(false)
  const user = getStoredAuthUser()
  const currentUser = useCurrentUser()
  const isOwner = user?.role === 'owner'
  const tenantId = isOwner ? getStoredSelectedTenantId(user.id) : user?.tenantId
  const close = () => void navigate('/students', { replace: true })

  if (
    !user ||
    !tenantId ||
    !hasMenuAccess(isOwner ? user : (currentUser.data ?? null), 'students')
  ) {
    return null
  }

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
      {isOwner ? (
        <StudentCreateForm onClose={close} headerActions={importButton} />
      ) : (
        <Dialog
          title="Tambah Siswa"
          onDismiss={close}
          headerActions={importButton}
        >
          <p className="px-5 pb-5 text-sm text-muted-foreground sm:px-6 sm:pb-6">
            Pilih Impor Excel untuk menambahkan profil siswa dari template.
          </p>
        </Dialog>
      )}
      {importOpen ? (
        <StudentImport
          key={`${user.id}:${tenantId}`}
          userId={user.id}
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
