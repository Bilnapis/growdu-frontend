import { useId } from 'react'
import { Select } from '@/components/ui/select'
import type { BankAccount, BankAccountOption } from '../api/invoices-api'

export function InvoiceBankAccountList({
  accounts,
}: {
  accounts: BankAccount[]
}) {
  if (!accounts.length) return null
  return (
    <ul className="space-y-2">
      {accounts.map((account) => (
        <li
          key={JSON.stringify([account.bankName, account.accountNumber])}
          className="invoice-bank min-w-0 [overflow-wrap:anywhere]"
        >
          <p>{account.bankName}</p>
          <strong>{account.accountNumber}</strong>
          <p>a.n. {account.accountHolder}</p>
        </li>
      ))}
    </ul>
  )
}

export function InvoiceBankAccountSelect({
  accounts,
  value,
  onChange,
  form,
  disabled,
}: {
  accounts: BankAccountOption[]
  value: string
  onChange: (value: string) => void
  form?: string
  disabled?: boolean
}) {
  const id = useId()
  return (
    <div className="invoice-field min-w-0">
      <label htmlFor={id}>Rekening tujuan</label>
      <Select
        id={id}
        form={form}
        required
        disabled={disabled}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
      >
        <option value="" disabled>
          Pilih rekening tujuan
        </option>
        {accounts.map((account) => (
          <option key={account.bankAccountKey} value={account.bankAccountKey}>
            {account.bankName} · {account.accountNumber}
          </option>
        ))}
      </Select>
    </div>
  )
}
