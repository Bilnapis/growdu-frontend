import { Outlet, useLocation, useNavigate, useParams } from 'react-router-dom'

import { ParentDetail } from '@/features/parents/components/ParentDetail'
import { ParentFormDialog } from '@/features/parents/components/ParentDialogs'
import { ParentManagement } from '@/features/parents/components/ParentManagement'

export function ParentsPage() {
  return (
    <>
      <ParentManagement />
      <Outlet />
    </>
  )
}

export function ParentCreatePage() {
  const navigate = useNavigate()
  return (
    <ParentFormDialog
      onClose={() => void navigate('/parents', { replace: true })}
      onSaved={(parent) =>
        void navigate(`/parents/${parent.id}`, {
          replace: true,
          state: 'parent-created',
        })
      }
    />
  )
}

export function ParentDetailPage() {
  const { id = '' } = useParams()
  const state: unknown = useLocation().state
  return <ParentDetail key={id} id={id} created={state === 'parent-created'} />
}
