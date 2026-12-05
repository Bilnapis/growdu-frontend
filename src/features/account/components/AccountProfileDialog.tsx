import { Dialog, DialogBody, DialogButton } from '@/components/ui/dialog'
import {
  useAccountProfile,
  useUpdateAccountProfile,
} from '../hooks/use-account-profile'
import { AccountProfileForm } from './AccountProfileForm'

export function AccountProfileDialog({
  onDismiss,
  returnFocusSelector,
}: {
  onDismiss: () => void
  returnFocusSelector: string
}) {
  const profile = useAccountProfile()
  const mutation = useUpdateAccountProfile()

  return (
    <Dialog
      title="Ubah Data Diri"
      description="Perbarui data diri dan email yang digunakan untuk masuk."
      size="small"
      isPending={mutation.isPending}
      onDismiss={onDismiss}
      returnFocusSelector={returnFocusSelector}
    >
      {profile.data ? (
        <AccountProfileForm
          key={profile.data.id}
          profile={profile.data}
          mutation={mutation}
          onDismiss={onDismiss}
        />
      ) : (
        <DialogBody>
          {profile.isPending ? (
            <p role="status" className="text-sm text-muted-foreground">
              Memuat data diri...
            </p>
          ) : (
            <div className="space-y-3">
              <p role="alert" className="text-sm text-destructive">
                Data diri belum dapat dimuat. Silakan coba lagi.
              </p>
              <DialogButton
                onClick={() => void profile.refetch()}
                disabled={profile.isFetching}
              >
                Coba lagi
              </DialogButton>
            </div>
          )}
        </DialogBody>
      )}
    </Dialog>
  )
}
