import { Dialog } from '@/components/ui/dialog'
import { useChangePassword } from '../hooks/use-change-password'
import { PasswordForm } from './PasswordForm'

export function PasswordChangeDialog({
  onDismiss,
  returnFocusSelector,
}: {
  onDismiss: () => void
  returnFocusSelector: string
}) {
  const mutation = useChangePassword()

  return (
    <Dialog
      title="Ubah Kata Sandi"
      description="Setelah kata sandi diubah, silakan masuk kembali dengan kata sandi baru."
      size="small"
      isPending={mutation.isPending}
      onDismiss={onDismiss}
      initialFocusSelector="input[name=currentPassword]"
      returnFocusSelector={returnFocusSelector}
    >
      <PasswordForm mutation={mutation} onDismiss={onDismiss} />
    </Dialog>
  )
}
