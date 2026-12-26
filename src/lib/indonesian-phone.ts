export function toIndonesianPhoneDigits(value?: string | null) {
  return value?.replace(/\D/g, '').replace(/^(?:62|0+)/, '') ?? ''
}

export function formatIndonesianPhoneNumber(digits: string) {
  return `+62${digits}`
}
