import { useRef, useState, type FormEvent } from 'react'
import { Edit3 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogButton,
  DialogFooter,
  DialogForm,
} from '@/components/ui/dialog'
import { ApiError } from '@/services/api-client'
import {
  useSaveSessionNotes,
  type ClassSession,
  type SessionNotes,
} from './api'

const fieldClass =
  'mt-1.5 block w-full resize-y rounded-md border border-input bg-[var(--color-surface)] px-3 py-2.5 text-sm font-normal leading-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50'

export function SessionNotesSection({ session }: { session: ClassSession }) {
  const [draft, setDraft] = useState<SessionNotes | null>(null)
  const [saved, setSaved] = useState(false)
  const submitting = useRef(false)
  const mutation = useSaveSessionNotes(session.id)
  const canEdit = !session.lockedAt && session.status !== 'cancelled'
  const conflict =
    mutation.error instanceof ApiError && mutation.error.status === 409

  function finishEditing() {
    setDraft(null)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      !draft ||
      !canEdit ||
      !draft.topic.trim() ||
      submitting.current ||
      mutation.isPending
    )
      return
    submitting.current = true
    mutation.mutate(
      { ...draft, topic: draft.topic.trim() },
      {
        onSuccess: () => {
          setSaved(true)
          finishEditing()
        },
        onSettled: () => {
          submitting.current = false
        },
      },
    )
  }

  return (
    <section
      className="rounded-lg border bg-card p-[18px]"
      aria-labelledby="session-notes-title"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="session-notes-title" className="text-sm font-bold">
          Materi &amp; Catatan Sesi Pertemuan
        </h2>
        {canEdit ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8 px-2"
            disabled={mutation.isPending}
            onClick={() => {
              mutation.reset()
              setSaved(false)
              setDraft({
                version: session.version,
                topic: session.topic ?? '',
                tutorNote: session.tutorNote ?? '',
              })
            }}
          >
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            Ubah
          </Button>
        ) : null}
      </div>
      <dl className="mt-2 space-y-2">
        <div>
          <dt className="text-xs font-bold">Topik</dt>
          <dd className="mt-1.5 whitespace-pre-wrap break-words rounded-md border px-3 py-2.5 text-xs leading-5">
            {session.topic || (
              <span className="text-muted-foreground">Belum diisi</span>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-bold">Catatan Tentor</dt>
          <dd className="mt-1.5 min-h-[62px] whitespace-pre-wrap break-words rounded-md border px-3 py-2.5 text-xs leading-5">
            {session.tutorNote || (
              <span className="text-muted-foreground">Belum diisi</span>
            )}
          </dd>
        </div>
      </dl>
      {saved ? (
        <p role="status" className="mt-3 text-xs text-[var(--color-success)]">
          Materi dan catatan berhasil disimpan.
        </p>
      ) : null}
      {draft ? (
        <Dialog
          title="Ubah Materi & Catatan Sesi"
          size="small"
          isPending={mutation.isPending}
          initialFocusSelector="#session-topic"
          onDismiss={() => {
            if (!mutation.isPending) {
              mutation.reset()
              finishEditing()
            }
          }}
        >
          <DialogForm onSubmit={submit}>
            <DialogBody>
              <label
                className="block text-xs font-bold"
                htmlFor="session-topic"
              >
                Topik
                <textarea
                  id="session-topic"
                  rows={2}
                  required
                  maxLength={2000}
                  disabled={mutation.isPending || !canEdit}
                  className={fieldClass}
                  placeholder="Isi topik sesi pertemuan"
                  value={draft.topic}
                  onChange={(event) =>
                    setDraft((current) =>
                      current
                        ? { ...current, topic: event.target.value }
                        : null,
                    )
                  }
                />
              </label>
              <label
                className="block text-xs font-bold"
                htmlFor="session-tutor-note"
              >
                Catatan Tentor
                <textarea
                  id="session-tutor-note"
                  rows={4}
                  maxLength={10000}
                  disabled={mutation.isPending || !canEdit}
                  className={fieldClass}
                  placeholder="Tambahkan catatan tentor"
                  value={draft.tutorNote}
                  onChange={(event) =>
                    setDraft((current) =>
                      current
                        ? { ...current, tutorNote: event.target.value }
                        : null,
                    )
                  }
                />
              </label>
              {mutation.isError ? (
                <p role="alert" className="text-xs text-destructive">
                  {conflict
                    ? 'Sesi berubah, terkunci, atau dibatalkan. Muat ulang halaman sebelum menyimpan kembali.'
                    : 'Materi dan catatan belum tersimpan. Silakan coba lagi.'}
                </p>
              ) : null}
            </DialogBody>
            <DialogFooter>
              <DialogButton
                variant="outline"
                disabled={mutation.isPending}
                onClick={() => {
                  mutation.reset()
                  finishEditing()
                }}
              >
                Batal
              </DialogButton>
              <DialogButton
                type="submit"
                disabled={mutation.isPending || !canEdit || !draft.topic.trim()}
              >
                {mutation.isPending ? 'Menyimpan...' : 'Simpan'}
              </DialogButton>
            </DialogFooter>
          </DialogForm>
        </Dialog>
      ) : null}
    </section>
  )
}
