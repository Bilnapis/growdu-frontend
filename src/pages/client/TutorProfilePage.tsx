import { Landmark } from 'lucide-react'

import { MobileAccount } from '@/features/account/components/MobileAccount'
import { PushNotificationCard } from '@/features/notifications/PushNotificationCard'
import { getStoredAuthUser } from '@/lib/auth-session'

export function TutorProfilePage() {
  const user = getStoredAuthUser()
  const displayName = user?.profileName?.trim() || user?.email || 'Tentor'
  const roleLabel = `Tentor ${user?.tenantName?.trim() || 'BimbelKit'}`

  return (
    <MobileAccount
      name={displayName}
      roleLabel={roleLabel}
      dashboardPath="/tutor/dashboard"
      profilePath="/tutor/profile"
      secondaryAction={{
        label: 'Ubah Data Rekening',
        description: 'Kelola rekening untuk penggajian',
        icon: Landmark,
        to: '/tutor/profile/bank-account',
      }}
      notificationSettings={<PushNotificationCard />}
    />
  )
}
