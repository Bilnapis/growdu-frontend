import { TutorPageHeader } from '@/components/TutorPageHeader'

import { PasswordForm } from '@/features/account/components/PasswordForm'
import { useChangePassword } from '@/features/account/hooks/use-change-password'

export function TutorPasswordEditPage() {
  const mutation = useChangePassword()

  return (
    <main className="min-h-dvh bg-background pb-6 text-foreground">
      <div className="mx-auto w-full max-w-[430px]">
        <TutorPageHeader
          title="Ubah Kata Sandi"
          backTo="/tutor/profile"
          backLabel="Kembali ke profil"
        />
        <div className="px-4 pt-4">
          <PasswordForm mutation={mutation} />
        </div>
      </div>
    </main>
  )
}
