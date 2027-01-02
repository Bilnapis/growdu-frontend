import { useState, type FormEvent } from 'react'
import { DeleteRecordDialog } from '@/components/ui/delete-record-dialog'
import type { RoomListItem } from '@/features/rooms/api/rooms-api'
import {
  useDeleteRoom,
  useUpdateRoomStatus,
} from '@/features/rooms/hooks/use-rooms'
import { ApiError } from '@/services/api-client'
import {
  Dialog,
  DialogBody,
  DialogButton,
  DialogFooter,
  DialogForm,
} from '@/components/ui/dialog'

export function RoomActionDialog({
  room,
  onClose,
}: {
  room: RoomListItem
  onClose: () => void
}) {
  const statusMutation = useUpdateRoomStatus()
  const [error, setError] = useState<string | null>(null)
  const pending = statusMutation.isPending
  const willDeactivate = room.status === 'active'
  const title = willDeactivate
    ? `Nonaktifkan ${room.name} (${room.code})?`
    : `Aktifkan ${room.name} (${room.code})?`

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    statusMutation.mutate(
      { id: room.id, status: willDeactivate ? 'inactive' : 'active' },
      {
        onSuccess: onClose,
        onError: (reason: unknown) =>
          setError(
            reason instanceof ApiError
              ? reason.message
              : 'Perubahan ruangan belum dapat diproses.',
          ),
      },
    )
  }

  return (
    <Dialog
      title={title}
      description={
        willDeactivate
          ? 'Menonaktifkan ruangan akan mencegah penjadwalan baru. Jadwal terdahulu tetap tersimpan.'
          : 'Ruangan aktif dapat dipilih kembali saat membuat atau mengubah jadwal.'
      }
      isPending={pending}
      onDismiss={onClose}
    >
      <DialogForm onSubmit={submit}>
        <DialogBody>
          {willDeactivate && room.activeGroupCount > 0 ? (
            <div className="mt-5 rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] p-4 text-sm text-[var(--color-danger)]">
              <p className="font-bold">Peringatan Operasional:</p>
              <p className="mt-1 leading-5">
                Ruangan ini digunakan oleh {room.activeGroupCount} kelompok
                aktif ({room.activeStudentCount} siswa). Alihkan jadwal ke
                ruangan lain bila diperlukan.
              </p>
            </div>
          ) : null}
          {error ? (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
            >
              {error}
            </p>
          ) : null}
        </DialogBody>
        <DialogFooter>
          <DialogButton
            type="button"
            variant="outline"
            disabled={pending}
            onClick={onClose}
          >
            Batal
          </DialogButton>
          <DialogButton
            type="submit"
            variant={willDeactivate ? 'destructive' : 'default'}
            disabled={pending}
          >
            {pending
              ? 'Memproses...'
              : willDeactivate
                ? 'Ya, Nonaktifkan Ruangan'
                : 'Aktifkan Ruangan'}
          </DialogButton>
        </DialogFooter>
      </DialogForm>
    </Dialog>
  )
}

export function RoomDeleteDialog({
  room,
  onClose,
  onDeleted,
  returnFocusSelector,
}: {
  room: RoomListItem
  onClose: () => void
  onDeleted: () => void
  returnFocusSelector?: string
}) {
  const remove = useDeleteRoom()
  return (
    <DeleteRecordDialog
      title={`Hapus ruangan “${room.name}” (${room.code})?`}
      description="Ruangan akan diarsipkan dan tidak bisa dipilih untuk jadwal baru."
      returnFocusSelector={returnFocusSelector}
      onConfirm={() => remove.mutateAsync(room.id)}
      onDismiss={onClose}
      onDeleted={onDeleted}
    />
  )
}
