import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getStoredAuthUser } from '@/lib/auth-session'
import { getStoredSelectedTenantId } from '@/lib/tenant-session'
import {
  getPaymentAccount,
  savePaymentAccount,
  type BankAccount,
} from '../api/invoices-api'
import { useInvoiceMutation } from '../hooks/use-invoices'
import {
  invoiceBankAccountValidationMessage,
  normalizeInvoiceBankAccounts,
} from '../invoice-format'
import { InvoiceError } from './InvoiceShared'
import '../invoices.css'

export const invoiceBankSettingsDescription =
  'Perubahan berlaku untuk invoice baru dan invoice belum lunas yang belum punya riwayat pembayaran atau bukti transfer.'

export function InvoiceBankSettings() {
  const user = getStoredAuthUser()
  if (user?.role !== 'owner') return null
  return (
    <InvoiceBankSettingsContent tenantId={getStoredSelectedTenantId(user.id)} />
  )
}

function InvoiceBankSettingsContent({ tenantId }: { tenantId: string | null }) {
  const query = useQuery({
    queryKey: ['invoices', tenantId, 'payment-account'],
    queryFn: ({ signal }) => getPaymentAccount(signal),
  })
  return (
    <section className="tenant-settings-panel invoices mt-5">
      <h2 className="text-xl font-semibold">Rekening Pembayaran SPP</h2>
      <p className="my-3 text-sm text-muted-foreground">
        {invoiceBankSettingsDescription}
      </p>
      {query.isPending ? (
        <p role="status">Memuat rekening...</p>
      ) : query.isError ? (
        <InvoiceError error={query.error} retry={() => void query.refetch()} />
      ) : (
        <InvoiceBankAccountForm
          key={tenantId}
          accounts={query.data.bankAccounts}
        />
      )}
    </section>
  )
}

export type InvoiceBankAccountRow = { id: string; account: BankAccount }

function InvoiceBankAccountForm({ accounts }: { accounts: BankAccount[] }) {
  const mutation = useInvoiceMutation(savePaymentAccount)
  const [draft, setDraft] = useState<InvoiceBankAccountRow[] | null>(null)
  const [validation, setValidation] = useState('')
  const [saved, setSaved] = useState(false)
  function edit(next: InvoiceBankAccountRow[]) {
    setDraft(next)
    setSaved(false)
    setValidation('')
    mutation.reset()
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mutation.isPending || !draft) return
    const cleaned = normalizeInvoiceBankAccounts(
      draft.map(({ account }) => account),
    )
    if (!cleaned) {
      setValidation(invoiceBankAccountValidationMessage)
      return
    }
    try {
      await mutation.mutateAsync(cleaned)
      setDraft(null)
      setSaved(true)
    } catch {
      setSaved(false)
    }
  }

  return (
    <form
      onSubmit={(event) => void submit(event)}
      aria-busy={mutation.isPending}
    >
      <InvoiceBankAccountEditor
        accounts={accounts}
        draft={draft}
        onChange={edit}
        disabled={mutation.isPending}
      >
        <Button type="submit" disabled={!draft || mutation.isPending}>
          {mutation.isPending ? 'Menyimpan...' : 'Simpan'}
        </Button>
      </InvoiceBankAccountEditor>
      {validation ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {validation}
        </p>
      ) : null}
      {mutation.isError ? <InvoiceError error={mutation.error} /> : null}
      {saved ? (
        <p className="invoice-success" role="status">
          Rekening pembayaran tersimpan.
        </p>
      ) : null}
    </form>
  )
}

export function InvoiceBankAccountEditor({
  accounts,
  draft,
  onChange,
  disabled,
  children,
}: {
  accounts: BankAccount[]
  draft: InvoiceBankAccountRow[] | null
  onChange: (rows: InvoiceBankAccountRow[]) => void
  disabled: boolean
  children?: ReactNode
}) {
  const rows =
    draft ?? accounts.map((account, index) => ({ id: String(index), account }))
  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-3">
      <legend className="sr-only">Daftar rekening tujuan SPP</legend>
      {rows.length ? (
        <ul className="space-y-3 [container-type:inline-size]">
          {rows.map((row, index) => (
            <li key={row.id}>
              <InvoiceBankAccountFields
                account={row.account}
                index={index}
                onChange={(account) =>
                  onChange(
                    rows.map((other) =>
                      other.id === row.id ? { ...other, account } : other,
                    ),
                  )
                }
                onRemove={() =>
                  onChange(rows.filter((other) => other.id !== row.id))
                }
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          Rekening pembayaran belum diatur.
        </p>
      )}
      <div className="invoice-actions justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            onChange([
              ...rows,
              {
                id: crypto.randomUUID(),
                account: {
                  bankName: '',
                  accountNumber: '',
                  accountHolder: '',
                },
              },
            ])
          }
        >
          <Plus size={16} aria-hidden="true" />
          Tambah rekening
        </Button>
        {children}
      </div>
    </fieldset>
  )
}

function InvoiceBankAccountFields({
  account,
  index,
  onChange,
  onRemove,
}: {
  account: BankAccount
  index: number
  onChange: (account: BankAccount) => void
  onRemove: () => void
}) {
  const fieldId = useId()
  return (
    <div className="grid min-w-0 grid-cols-1 items-end gap-3 rounded-lg border p-3.5 [@container_(min-width:450px)]:grid-cols-3">
      <div className="col-span-full flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Rekening {index + 1}</h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-[30px] border-[var(--color-danger-border)] bg-[var(--color-surface)] px-[9px] text-xs text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] hover:text-[var(--color-danger)]"
          onClick={onRemove}
          aria-label={`Hapus rekening ${index + 1}`}
        >
          <Trash2 size={14} aria-hidden="true" />
          Hapus
        </Button>
      </div>
      {(
        [
          {
            name: 'bankName',
            label: 'Nama bank',
            placeholder: 'Masukkan nama bank',
            max: 100,
          },
          {
            name: 'accountNumber',
            label: 'Nomor rekening',
            placeholder: 'Masukkan nomor rekening',
            max: 40,
          },
          {
            name: 'accountHolder',
            label: 'Nama pemilik rekening',
            placeholder: 'Masukkan nama pemilik',
            max: 150,
          },
        ] as const
      ).map((field) => (
        <div key={field.name} className="invoice-field min-w-0">
          <label htmlFor={fieldId + '-' + field.name}>{field.label}</label>
          <Input
            id={fieldId + '-' + field.name}
            value={account[field.name]}
            placeholder={field.placeholder}
            onChange={(event) =>
              onChange({ ...account, [field.name]: event.target.value })
            }
            maxLength={field.max}
            required
            inputMode={field.name === 'accountNumber' ? 'numeric' : undefined}
          />
        </div>
      ))}
    </div>
  )
}
