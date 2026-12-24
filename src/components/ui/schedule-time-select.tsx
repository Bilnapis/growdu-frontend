import { Select, type SelectProps } from '@/components/ui/select'

const scheduleTimeOptions = Array.from({ length: 48 }, (_, index) => {
  const hour = String(Math.floor(index / 2)).padStart(2, '0')
  const minute = index % 2 === 0 ? '00' : '30'
  return `${hour}:${minute}`
})

type ScheduleTimeSelectProps = Omit<
  SelectProps,
  'children' | 'defaultValue' | 'value' | 'multiple' | 'size'
> & {
  value: string
}

export function ScheduleTimeSelect({ value, ...props }: ScheduleTimeSelectProps) {
  return (
    <Select {...props} value={value}>
      {value && !scheduleTimeOptions.includes(value) ? (
        <option value={value} disabled>
          {value}
        </option>
      ) : null}
      {scheduleTimeOptions.map((time) => (
        <option value={time} key={time}>
          {time}
        </option>
      ))}
    </Select>
  )
}
