import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody } from '@/components/ui/dialog'

export function MacNotificationHelp() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        className="mt-1 inline-block rounded text-left text-[11px] font-normal text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? 'mac-notification-help' : undefined}
        onClick={() => setOpen(true)}
      >
        Panduan notifikasi macOS
      </button>
      {open ? (
        <Dialog
          id="mac-notification-help"
          title="Izinkan notifikasi Google Chrome di macOS"
          size="small"
          onDismiss={() => setOpen(false)}
        >
          <DialogBody>
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">
              <li>
                Buka menu Apple → System Settings (Pengaturan Sistem) →
                Notifications (Notifikasi).
              </li>
              <li>
                Pilih Google Chrome, lalu aktifkan Allow Notifications (Izinkan
                Notifikasi) dan tampilan banner.
              </li>
              <li>
                Pastikan Focus / Do Not Disturb tidak membisukan Chrome saat
                menguji.
              </li>
              <li>
                Kembali ke GrowDu, lalu tekan Kirim Notifikasi Percobaan setelah
                jeda pengiriman selesai.
              </li>
            </ol>
            <a
              href="https://support.apple.com/guide/mac-help/mchl205da693/mac"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block rounded text-sm font-semibold text-primary-text underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Lihat panduan Apple
              <span className="sr-only"> (dibuka di tab baru)</span>
            </a>
            <Button size="lg" className="w-full" onClick={() => setOpen(false)}>
              Mengerti
            </Button>
          </DialogBody>
        </Dialog>
      ) : null}
    </>
  )
}
