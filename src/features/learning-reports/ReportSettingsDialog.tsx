import { useState } from 'react'
import { InfoIcon } from 'lucide-react'
import {
  Dialog,
  DialogBody,
  DialogButton,
  DialogFooter,
  DialogForm,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { FormSection } from '@/components/ui/form-section'
import { saveReportSettings, type ReportSettings } from './api'
import { useReportMutation } from './hooks'
import { dateLabel } from './format'
import { ReportError } from './ReportShared'

export function ReportSettingsDialog({
  settings,
  onClose,
}: {
  settings: ReportSettings
  onClose: () => void
}) {
  const [enabled, setEnabled] = useState(settings.enabled)
  const [day, setDay] = useState(String(settings.generationDay))
  const [version] = useState(settings.version)
  const mutation = useReportMutation(saveReportSettings)
  const validDay = /^\d+$/.test(day) && Number(day) >= 1 && Number(day) <= 31
  return (
    <Dialog
      id="report-settings-dialog"
      className="[container-type:inline-size] [&>header]:items-start [&_button]:h-auto [&_button]:min-h-9 [&_button]:whitespace-normal [&_button]:[overflow-wrap:anywhere] [&_button]:transition-[background-color,opacity] [&_button]:duration-[120ms] [&_button]:ease-out [&>header_button]:min-w-10 motion-safe:[&_footer_button]:transition-[background-color,opacity,scale] motion-safe:[&_footer_button]:duration-[120ms,120ms,150ms] motion-safe:[&_footer_button:not(:disabled):active]:[scale:0.96] [@media_(hover:none)]:[&_button:hover]:bg-[var(--color-bg)] [@media_(hover:none)]:[&_button:hover]:text-foreground [@media_(hover:none)]:[&_button[type=submit]:hover]:bg-primary [@media_(hover:none)]:[&_button[type=submit]:hover]:text-primary-foreground"
      title="Pengaturan Laporan"
      size="medium"
      isPending={mutation.isPending}
      onDismiss={onClose}
    >
      <DialogForm
        onSubmit={(event) => {
          event.preventDefault()
          if (!validDay || mutation.isPending) return
          mutation.mutate(
            { version, enabled, generationDay: Number(day) },
            { onSuccess: onClose },
          )
        }}
      >
        <DialogBody>
          <FormSection
            title="Jadwal & Otomatisasi"
            description="Atur pembuatan draft laporan bulanan untuk dilengkapi oleh tentor."
          >
            <div className="grid min-w-0 gap-4 text-[13px] leading-normal">
              <fieldset
                disabled={mutation.isPending}
                className="grid min-w-0 gap-6"
              >
                <legend className="sr-only">Jadwal laporan otomatis</legend>
                <div className="grid min-w-0 grid-cols-2 items-center gap-x-4 gap-y-2">
                  <div className="grid min-w-0 gap-1 [overflow-wrap:anywhere] [&_label]:font-semibold [&_p]:text-xs [&_p]:text-muted-foreground">
                    <label htmlFor="report-generation-day">
                      Tanggal pembuatan setiap bulan
                    </label>
                    <p id="report-generation-day-help">
                      Diproses mulai pukul 00.00 WIB. Jika tanggal tidak
                      tersedia, gunakan hari terakhir bulan tersebut.
                    </p>
                  </div>
                  <div className="flex min-w-0 flex-col items-end justify-end gap-1">
                    <Input
                      id="report-generation-day"
                      className="w-[60px] max-w-full text-center"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={31}
                      required
                      value={day}
                      aria-describedby={`report-generation-day-help${!validDay ? ' report-generation-day-validation' : ''}`}
                      aria-invalid={!validDay}
                      onChange={(event) => setDay(event.target.value)}
                    />
                    {!validDay ? (
                      <p
                        id="report-generation-day-validation"
                        className="text-xs text-[var(--color-danger)]"
                        role="alert"
                      >
                        Masukkan tanggal antara 1 dan 31.
                      </p>
                    ) : null}
                  </div>
                </div>
                <div className="grid min-w-0 grid-cols-2 items-center gap-x-4 gap-y-2">
                  <div className="grid min-w-0 gap-1 [overflow-wrap:anywhere] [&_label]:font-semibold [&_p]:text-xs [&_p]:text-muted-foreground">
                    <label
                      htmlFor="report-automation"
                      id="report-automation-label"
                    >
                      Generate laporan otomatis
                    </label>
                    <p id="report-automation-help">
                      Buat draft laporan otomatis pada tanggal yang ditentukan.
                    </p>
                  </div>
                  <input
                    id="report-automation"
                    className="h-6 w-10 justify-self-end cursor-pointer appearance-none rounded-full border border-[var(--color-neutral-500)] bg-[var(--color-neutral-500)] transition-colors duration-[120ms] ease-out before:my-0.5 before:ms-0.5 before:block before:size-[18px] before:rounded-full before:bg-[var(--color-surface)] before:shadow-[var(--shadow-sm)] before:content-[''] checked:border-primary-text checked:bg-primary-text checked:before:ms-[18px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 motion-safe:before:transition-[margin-inline-start] motion-safe:before:duration-150 motion-safe:before:ease-out [@media_(forced-colors:active)]:appearance-auto [@media_(forced-colors:active)]:before:hidden"
                    type="checkbox"
                    role="switch"
                    aria-labelledby="report-automation-label"
                    aria-describedby="report-automation-help"
                    checked={enabled}
                    onChange={(event) => setEnabled(event.target.checked)}
                  />
                </div>
              </fieldset>
              <section
                className="grid gap-4 rounded-[var(--radius-lg)] bg-[var(--color-brand-50)] p-4 text-[13px] leading-normal"
                aria-labelledby="report-generation-info"
              >
                <div className="flex items-center gap-2 text-primary-text [&_h3]:text-sm [&_h3]:font-semibold">
                  <InfoIcon
                    size={18}
                    strokeWidth={2}
                    className="shrink-0"
                    aria-hidden="true"
                  />
                  <h3 id="report-generation-info">Pembuatan draft laporan</h3>
                </div>
                <p>
                  {validDay
                    ? `Contoh: tanggal ${day} Oktober membuat draft laporan September. `
                    : ''}
                  Tentor melengkapi isi dan menerbitkan laporannya sendiri.
                </p>
                {settings.nextRunDate ? (
                  <dl className="grid gap-1 [&_dt]:text-xs [&_dt]:text-[var(--color-neutral-600)] [&_dd]:font-semibold [&_dd]:[overflow-wrap:anywhere]">
                    <dt>Jadwal berikutnya sesuai pengaturan tersimpan</dt>
                    <dd>{dateLabel(settings.nextRunDate)} · 00.00 WIB</dd>
                  </dl>
                ) : null}
              </section>
            </div>
          </FormSection>
          {mutation.isError ? <ReportError error={mutation.error} /> : null}
        </DialogBody>
        <DialogFooter>
          <DialogButton
            variant="outline"
            disabled={mutation.isPending}
            onClick={onClose}
          >
            Batal
          </DialogButton>
          <DialogButton
            type="submit"
            disabled={!validDay || mutation.isPending}
          >
            {mutation.isPending ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </DialogButton>
        </DialogFooter>
      </DialogForm>
    </Dialog>
  )
}
