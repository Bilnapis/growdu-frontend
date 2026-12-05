import type { InputHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

type SwitchProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'role'>

export function Switch({ className, ...props }: SwitchProps) {
  return (
    <input
      {...props}
      type="checkbox"
      role="switch"
      className={cn(
        "h-6 w-10 cursor-pointer appearance-none rounded-full border border-[var(--color-neutral-500)] bg-[var(--color-neutral-500)] transition-colors duration-[120ms] ease-out before:my-0.5 before:ms-0.5 before:block before:size-[18px] before:rounded-full before:bg-[var(--color-surface)] before:shadow-[var(--shadow-sm)] before:content-[''] checked:border-primary-text checked:bg-primary-text checked:before:ms-[18px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 motion-safe:before:transition-[margin-inline-start] motion-safe:before:duration-150 motion-safe:before:ease-out [@media_(forced-colors:active)]:appearance-auto [@media_(forced-colors:active)]:before:hidden",
        className,
      )}
    />
  )
}
