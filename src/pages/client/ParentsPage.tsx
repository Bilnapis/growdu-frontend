import { Upload } from 'lucide-react'
import { useState } from 'react'
import {
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
} from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { ParentDetail } from '@/features/parents/components/ParentDetail'
import { ParentFormDialog } from '@/features/parents/components/ParentDialogs'
import { ParentImport } from '@/features/parents/components/ParentImport'
import { ParentManagement } from '@/features/parents/components/ParentManagement'
import { useCurrentUser } from '@/hooks/use-current-user'
import { getStoredAuthUser } from '@/lib/auth-session'
import { hasMenuAccess } from '@/lib/menu-access'
import { getStoredSelectedTenantId } from '@/lib/tenant-session'

export function ParentsPage() {
  return <ParentManagement />
}

export function ParentCreatePage() {
  const navigate = useNavigate()
  const onImported = useOutletContext<(count: number) => void>()
  const [importOpen, setImportOpen] = useState(false)
  const user = getStoredAuthUser()
  const currentUser = useCurrentUser()
  const isOwner = user?.role === 'owner'
  const tenantId = isOwner ? getStoredSelectedTenantId(user.id) : user?.tenantId
  const close = () => void navigate('/parents', { replace: true })

  const importScope =
    user &&
    tenantId &&
    hasMenuAccess(isOwner ? user : (currentUser.data ?? null), 'students')
      ? { userId: user.id, tenantId }
      : null

  return (
    <>
      <ParentFormDialog
        onClose={close}
        onSaved={(parent) =>
          void navigate(`/parents/${parent.id}`, {
            replace: true,
            state: 'parent-created',
          })
        }
        headerActions={
          importScope ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0 px-2.5 text-xs sm:px-3 sm:text-sm"
              aria-haspopup="dialog"
              onClick={(event) => {
                event.currentTarget.focus()
                setImportOpen(true)
              }}
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Impor Excel
            </Button>
          ) : undefined
        }
      />
      {importOpen && importScope ? (
        <ParentImport
          key={`${importScope.userId}:${importScope.tenantId}`}
          {...importScope}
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

export function ParentDetailPage() {
  const { id = '' } = useParams()
  const state: unknown = useLocation().state
  return <ParentDetail key={id} id={id} created={state === 'parent-created'} />
}
