import { Upload } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { TutorForm } from '@/features/tutors/components/TutorForm'
import { TutorImport } from '@/features/tutors/components/TutorImport'
import { useCurrentUser } from '@/hooks/use-current-user'
import { getStoredAuthUser } from '@/lib/auth-session'
import { hasMenuAccess } from '@/lib/menu-access'
import { getStoredSelectedTenantId } from '@/lib/tenant-session'

export function TutorCreatePage() {
  const navigate = useNavigate()
  const onImported = useOutletContext<(count: number) => void>()
  const [importOpen, setImportOpen] = useState(false)
  const user = getStoredAuthUser()
  const currentUser = useCurrentUser()
  const isOwner = user?.role === 'owner'
  const tenantId = isOwner ? getStoredSelectedTenantId(user.id) : user?.tenantId
  const importScope =
    user &&
    tenantId &&
    hasMenuAccess(isOwner ? user : (currentUser.data ?? null), 'tutors')
      ? { userId: user.id, tenantId }
      : null

  return (
    <>
      <TutorForm
        headerActions={
          importScope
            ? (isPending) => (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0 px-2.5 text-xs sm:px-3 sm:text-sm"
                  aria-haspopup="dialog"
                  disabled={isPending}
                  onClick={(event) => {
                    event.currentTarget.focus()
                    setImportOpen(true)
                  }}
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  Impor Excel
                </Button>
              )
            : undefined
        }
      />
      {importOpen && importScope ? (
        <TutorImport
          key={`${importScope.userId}:${importScope.tenantId}`}
          {...importScope}
          onClose={() => setImportOpen(false)}
          onImported={(count) => {
            onImported(count)
            void navigate('/tutors', { replace: true })
          }}
        />
      ) : null}
    </>
  )
}
