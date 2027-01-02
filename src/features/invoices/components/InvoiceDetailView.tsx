import { DetailBackLink } from '@/components/ui/detail-back-link'
import { useEffect, useState, type ReactNode } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { CheckCircle2, CircleAlert, Clock3, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  invoicePaymentStatusLabels,
  type InvoiceDetail,
} from '../api/invoices-api'
import { useInvoice, useInvoiceSubmissions } from '../hooks/use-invoices'
import { dateLabel, periodLabel, rupiah, timeLabel } from '../invoice-format'
import {
  InvoiceChargeTable,
  InvoiceError,
  InvoiceLoading,
  InvoiceMetadata,
  InvoicePanel,
  InvoicePdfButton,
} from './InvoiceShared'
import { EditInvoiceDialog, ReverseInvoiceDialog } from './InvoiceDialogs'
import { InvoiceBankAccountList } from './InvoiceBankAccounts'
import { InvoicePaymentDialog } from './InvoicePaymentForm'
import { InvoiceSubmissionPanel } from './InvoiceSubmissionPanel'
import { InvoiceVerificationDialog } from './InvoiceVerificationDialog'
import { StudentOverdueInvoicesDialog } from './StudentOverdueInvoicesDialog'
import '../invoices.css'

const eventLabels: Record<string, string> = {
  issued: 'Invoice diterbitkan',
  items_updated: 'Rincian tagihan diperbarui',
  payment_recorded: 'Pembayaran dicatat',
  payment_reversed: 'Pencatatan pelunasan dibatalkan',
  student_status_changed: 'Status siswa diperbarui',
  payment_submission_created: 'Bukti pembayaran dikirim',
  payment_submission_approved: 'Bukti pembayaran disetujui',
  payment_submission_rejected: 'Bukti pembayaran ditolak',
  payment_submission_cancelled: 'Pengajuan bukti dibatalkan',
}

export function InvoiceDetailView({ id }: { id: string }) {
  const query = useInvoice(id)
  const [submissionPage, setSubmissionPage] = useState(1)
  const submissions = useInvoiceSubmissions(id, submissionPage)
  const [editing, setEditing] = useState(false)
  const [params, setParams] = useSearchParams()
  const invoice = query.data
  const { hash } = useLocation()
  const hasInvoice = Boolean(invoice)
  useEffect(() => {
    if (hasInvoice && hash === '#invoice-verification')
      document
        .getElementById('invoice-verification')
        ?.scrollIntoView({ block: 'start' })
  }, [hasInvoice, hash])
  function closeAction() {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        next.delete('action')
        return next
      },
      { replace: true },
    )
  }
  return (
    <div className="invoices">
      {query.isPending ? (
        <InvoiceLoading />
      ) : !invoice || query.isError ? (
        <InvoiceError error={query.error} retry={() => void query.refetch()} />
      ) : (
        <>
          <DetailBackLink to="/invoices">
            Kembali ke daftar invoice SPP
          </DetailBackLink>
          <header className="invoice-page-header">
            <h1>Detail Invoice</h1>
            <div className="invoice-actions">
              <InvoicePdfButton id={id} number={invoice.number} />
              {invoice.status === 'paid' ? (
                <Button
                  size="sm"
                  onClick={() => setParams({ action: 'reverse' })}
                >
                  Ubah Status
                </Button>
              ) : invoice.paymentStatus === 'verifying' ? (
                <Button
                  size="sm"
                  onClick={() => setParams({ action: 'verify' })}
                >
                  Verifikasi Pembayaran
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => setParams({ action: 'payment' })}
                >
                  Tandai Lunas
                </Button>
              )}
            </div>
          </header>
          <div className="invoice-detail-grid">
            <div className="invoice-stack">
              <InvoiceMetadata invoice={invoice} />
              <InvoicePanel
                title="Informasi Siswa & Kontak Orang Tua/Wali"
                description="Pihak tertagih serta kontak orang tua untuk invoice dan laporan."
              >
                <dl className="invoice-contact-grid">
                  {[
                    [
                      'Nama Siswa / NIS',
                      `${invoice.studentName} (${invoice.snapshot.studentCode})`,
                    ],
                    ['Nama Orang Tua / Wali', invoice.snapshot.parentName],
                    [
                      'Jenjang & Sekolah',
                      `${invoice.snapshot.educationLevel} · ${invoice.snapshot.school}`,
                    ],
                    [
                      'Nomor Handphone Orang Tua / Wali',
                      invoice.snapshot.parentPhone,
                    ],
                    [
                      'Kelompok Belajar',
                      invoice.groups.map((group) => group.name).join(', '),
                    ],
                    ['Email Orang Tua', invoice.snapshot.parentEmail],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value || 'Belum diisi'}</dd>
                    </div>
                  ))}
                </dl>
              </InvoicePanel>
              <InvoicePanel
                title="Rincian Tagihan"
                description={`Daftar tagihan SPP ${periodLabel(invoice.period)}.`}
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={invoice.status === 'paid'}
                    onClick={() => setEditing(true)}
                    title={
                      invoice.status === 'paid'
                        ? 'Batalkan pelunasan sebelum mengubah rincian.'
                        : undefined
                    }
                  >
                    <Pencil size={15} aria-hidden="true" />
                    Ubah
                  </Button>
                }
              >
                <InvoiceChargeTable invoice={invoice} />
              </InvoicePanel>
              <details className="invoice-panel">
                <summary className="cursor-pointer text-sm font-semibold">
                  Riwayat Invoice
                </summary>
                <ol className="invoice-history mt-4">
                  {invoice.events.map((event) => (
                    <li key={event.id}>
                      <strong>
                        {eventLabels[event.type] ?? 'Invoice diperbarui'}
                      </strong>
                      <time dateTime={event.createdAt}>
                        {timeLabel(event.createdAt)}
                      </time>
                      {typeof event.details.reason === 'string' ? (
                        <p>{event.details.reason}</p>
                      ) : null}
                    </li>
                  ))}
                </ol>
                {invoice.payments
                  .filter((payment) => payment.reversedAt)
                  .map((payment) => (
                    <p
                      key={payment.id}
                      className="mt-3 text-xs text-muted-foreground"
                    >
                      Pembayaran {rupiah(payment.amount)} pada{' '}
                      {dateLabel(payment.paidAt)}
                      {payment.bankAccount
                        ? ` via ${payment.bankAccount.bankName} · ${payment.bankAccount.accountNumber}`
                        : ''}{' '}
                      dibatalkan: {payment.reversalReason}
                    </p>
                  ))}
              </details>
            </div>
            <aside className="invoice-stack">
              <InvoicePaymentPanel invoice={invoice}>
                <InvoiceSubmissionPanel
                  invoice={invoice}
                  query={submissions}
                  onPageChange={setSubmissionPage}
                />
              </InvoicePaymentPanel>
              <InvoicePanel title="Rekening Tujuan Bimbel">
                {invoice.snapshot.bankAccounts.length ? (
                  <InvoiceBankAccountList
                    accounts={invoice.snapshot.bankAccounts}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Rekening tujuan belum tersedia. Pembayaran tunai tetap
                    tersedia.
                  </p>
                )}
              </InvoicePanel>
              {invoice.billingBlocked ? (
                <div className="invoice-feedback" role="status">
                  <strong>Siswa nonaktif karena tunggakan SPP</strong>
                  <p>
                    Seluruh tunggakan yang melewati tenggang harus dilunasi agar
                    siswa dapat aktif kembali.
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-haspopup="dialog"
                    onClick={() => setParams({ action: 'overdue' })}
                  >
                    Lihat tunggakan siswa
                  </Button>
                </div>
              ) : null}
            </aside>
          </div>
          {editing ? (
            <EditInvoiceDialog
              invoice={invoice}
              onClose={() => setEditing(false)}
            />
          ) : null}
          {params.get('action') === 'reverse' && invoice.status === 'paid' ? (
            <ReverseInvoiceDialog invoice={invoice} onClose={closeAction} />
          ) : null}
          {params.get('action') === 'payment' ? (
            <InvoicePaymentDialog id={id} onClose={closeAction} />
          ) : null}
          {params.get('action') === 'verify' ? (
            <InvoiceVerificationDialog id={id} onDismiss={closeAction} />
          ) : null}
          {params.get('action') === 'overdue' ? (
            <StudentOverdueInvoicesDialog
              studentId={invoice.studentId}
              studentName={invoice.studentName}
              currentInvoiceId={id}
              onDismiss={closeAction}
            />
          ) : null}
        </>
      )}
    </div>
  )
}

function InvoicePaymentPanel({
  invoice,
  children,
}: {
  invoice: InvoiceDetail
  children: ReactNode
}) {
  const payment = invoice.payments.find((item) => !item.reversedAt)
  return (
    <InvoicePanel title="Status Pembayaran">
      <div
        className={`invoice-status-box invoice-status-box-${invoice.paymentStatus}`}
      >
        {invoice.status === 'paid' ? (
          <CheckCircle2 size={20} aria-hidden="true" />
        ) : invoice.paymentStatus === 'verifying' ? (
          <Clock3 size={20} aria-hidden="true" />
        ) : (
          <CircleAlert size={20} aria-hidden="true" />
        )}
        <div>
          {invoicePaymentStatusLabels[invoice.paymentStatus]}
          <p>
            {payment
              ? `Dibayar ${timeLabel(payment.paidAt)}`
              : `Jatuh tempo ${dateLabel(invoice.dueDate)}`}
          </p>
        </div>
      </div>
      {invoice.paymentStatus === 'rejected' ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Bukti pembayaran ditolak. Orang tua dapat mengirim ulang bukti yang
          sesuai.
        </p>
      ) : null}
      {invoice.status === 'overdue' && invoice.paymentStatus !== 'overdue' ? (
        <p className="mt-3 text-sm text-destructive">
          Tagihan sudah melewati jatuh tempo dan tetap tercatat sebagai
          tunggakan sampai pelunasan disetujui.
        </p>
      ) : null}
      {payment ? (
        <>
          <dl className="invoice-payment-info">
            <div>
              <dt>Metode Pembayaran</dt>
              <dd>{payment.method === 'cash' ? 'Tunai' : 'Transfer Bank'}</dd>
            </div>
            {payment.bankAccount ? (
              <div>
                <dt>Rekening tujuan</dt>
                <dd className="break-words">
                  {payment.bankAccount.bankName} ·{' '}
                  {payment.bankAccount.accountNumber}
                </dd>
              </div>
            ) : null}
            <div>
              <dt>No. Referensi Bank</dt>
              <dd>{payment.reference || '—'}</dd>
            </div>
            <div>
              <dt>Nominal Diterima</dt>
              <dd className="font-bold text-primary">
                {rupiah(payment.amount)}
              </dd>
            </div>
            <div>
              <dt>Diverifikasi Oleh</dt>
              <dd>{payment.recordedByName}</dd>
            </div>
          </dl>
          {payment.note ? (
            <p className="mt-4 text-xs text-muted-foreground whitespace-pre-wrap break-words">
              {payment.note}
            </p>
          ) : null}
        </>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">
          Jika belum lunas, siswa menjadi nonaktif mulai{' '}
          {dateLabel(invoice.suspensionDate)}.
        </p>
      )}
      {children}
    </InvoicePanel>
  )
}
