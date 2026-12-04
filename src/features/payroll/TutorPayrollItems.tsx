import type { PayrollDetail } from './api'
import { rupiah } from './format'

export function TutorPayrollItems({
  payroll,
}: {
  payroll: Pick<PayrollDetail, 'items' | 'total'>
}) {
  return (
    <>
      {payroll.items.length ? (
        <ul className="space-y-3">
          {payroll.items.map((item) => (
            <li key={item.id} className="min-w-0 rounded-md border p-3">
              <h3 className="text-sm font-semibold">{item.description}</h3>
              {item.kind !== 'teaching' ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.kind === 'addition' ? 'Tambahan' : 'Potongan'}
                </p>
              ) : null}
              <dl className="payroll-contact mt-3">
                {item.kind === 'teaching' ? (
                  <>
                    <div>
                      <dt>Tarif per sesi</dt>
                      <dd>{rupiah(item.rate)}</dd>
                    </div>
                    <div>
                      <dt>Jumlah sesi</dt>
                      <dd>{item.quantity} sesi</dd>
                    </div>
                  </>
                ) : null}
                <div>
                  <dt>Subtotal</dt>
                  <dd>{rupiah(item.subtotal)}</dd>
                </div>
              </dl>
              {item.sessionAdjustment ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  {item.sourceCount} dari presensi, koreksi{' '}
                  {item.sessionAdjustment > 0 ? '+' : ''}
                  {item.sessionAdjustment}
                  <br />
                  {item.correctionReason}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">Belum ada rincian gaji.</p>
      )}
      <dl className="payroll-contact mt-4 border-t pt-4">
        <div>
          <dt>Total gaji</dt>
          <dd>{rupiah(payroll.total)}</dd>
        </div>
      </dl>
    </>
  )
}
