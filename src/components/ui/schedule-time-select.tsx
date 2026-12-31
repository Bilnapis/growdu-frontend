import { Select, type SelectProps } from '@/components/ui/select'

const quarterHourOptions = Array.from({ length: 96 }, (_, index) => {
  const hour = String(Math.floor(index / 4)).padStart(2, '0')
  const minute = String((index % 4) * 15).padStart(2, '0')
  return `${hour}:${minute}`
})
const halfHourOptions = quarterHourOptions.filter((_, index) => index % 2 === 0)

type ScheduleTimeSelectProps = Omit<
  SelectProps,
  'children' | 'defaultValue' | 'value' | 'multiple' | 'size'
> & {
  value: string
  minuteStep?: 15 | 30
}

export function ScheduleTimeSelect({
  value,
  minuteStep = 30,
  ...props
}: ScheduleTimeSelectProps) {
  const scheduleTimeOptions =
    minuteStep === 15 ? quarterHourOptions : halfHourOptions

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
