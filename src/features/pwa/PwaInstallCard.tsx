import { useState } from 'react'
import { useIsMutating } from '@tanstack/react-query'
import { CheckCircle2, Download, RefreshCw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogBody } from '@/components/ui/dialog'
import { applyPwaUpdate, requestInstall, usePwa } from './pwa-store'

export function PwaInstallCard() {
  const pwa = usePwa()
  const mutations = useIsMutating()
  const [dialog, setDialog] = useState<'install' | 'update' | null>(null)
  const isAppleMobile =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const busy = pwa.prompting || pwa.updating
  let label = 'Lihat Cara Memasang'
  if (pwa.standalone) label = 'Terinstal'
  else if (pwa.prompting) label = 'Memproses…'
  else if (pwa.installable) label = 'Install GrowDu'

  return (
    <section
      className="mt-5 rounded-[10px] border bg-card p-4"
      aria-labelledby="pwa-install-title"
    >
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
          <Download className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h2 id="pwa-install-title" className="text-sm font-bold">
            Aplikasi GrowDu
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {pwa.standalone
              ? 'Anda sedang menggunakan aplikasi GrowDu.'
              : 'Akses jadwal dan laporan langsung dari layar utama perangkat.'}
          </p>
        </div>
      </div>
      <Button
        className="mt-4 w-full"
        disabled={pwa.standalone || busy}
        onClick={() => {
          if (pwa.installable) void requestInstall()
          else setDialog('install')
        }}
      >
        {pwa.standalone ? (
          <CheckCircle2 className="mr-2 h-4 w-4" aria-hidden="true" />
        ) : null}
        {label}
      </Button>
      <p role="status" className="mt-2 text-xs text-muted-foreground">
        {pwa.message}
      </p>
      {pwa.updateReady ? (
        <div className="mt-3 border-t pt-3">
          <p className="text-xs text-muted-foreground">
            Pembaruan tersedia. Refresh aplikasi untuk menerapkannya, atau pilih
            Perbarui aplikasi setelah pekerjaan tersimpan.
          </p>
          <Button
            variant="outline"
            className="mt-2 w-full"
            disabled={busy || mutations > 0 || !pwa.online}
            onClick={() => setDialog('update')}
          >
            <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
            {pwa.updating ? 'Memperbarui…' : 'Perbarui aplikasi'}
          </Button>
        </div>
      ) : null}
      {dialog === 'install' ? (
        <Dialog
          title="Pasang GrowDu"
          size="small"
          onDismiss={() => setDialog(null)}
        >
          <DialogBody>
            <p className="text-sm text-muted-foreground">
              Ikon GrowDu akan tersedia di layar utama. Jadwal dan pengiriman
              laporan tetap membutuhkan internet.
            </p>
            <ol className="list-decimal space-y-2 pl-5 text-sm">
              {isAppleMobile ? (
                <>
                  <li>Buka GrowDu di Safari, lalu buka menu Bagikan.</li>
                  <li>Pilih Tambah ke Layar Utama (Add to Home Screen).</li>
                  <li>
                    Aktifkan Open as Web App bila tersedia, lalu pilih Tambah.
                  </li>
                </>
              ) : (
                <>
                  <li>
                    Buka menu browser, biasanya melalui tombol tiga titik.
                  </li>
                  <li>
                    Pilih Install aplikasi atau Tambahkan ke layar utama, lalu
                    ikuti konfirmasi browser.
                  </li>
                  <li>
                    Buka GrowDu dari ikon pada layar utama atau daftar aplikasi.
                  </li>
                </>
              )}
            </ol>
            <p className="text-sm text-muted-foreground">
              Jika dibuka dari WhatsApp atau Instagram, pilih Buka di browser
              terlebih dahulu. Jika pilihan pemasangan belum tersedia, coba
              Chrome pada Android atau Safari pada iPhone. GrowDu tetap dapat
              digunakan di browser.
            </p>
            <Button size="lg" className="w-full" onClick={() => setDialog(null)}>
              Mengerti
            </Button>
          </DialogBody>
        </Dialog>
      ) : null}
      {dialog === 'update' ? (
        <Dialog
          title="Perbarui aplikasi?"
          description="Halaman ini akan dimuat ulang. Pastikan pekerjaan Anda sudah tersimpan."
          size="small"
          onDismiss={() => setDialog(null)}
        >
          <DialogBody>
            <div className="flex flex-wrap justify-end gap-2">
              <Button size="lg" variant="outline" onClick={() => setDialog(null)}>
                Nanti
              </Button>
              <Button
                size="lg"
                disabled={mutations > 0 || !pwa.online || busy}
                onClick={() => {
                  setDialog(null)
                  void applyPwaUpdate()
                }}
              >
                Perbarui
              </Button>
            </div>
          </DialogBody>
        </Dialog>
      ) : null}
    </section>
  )
}
