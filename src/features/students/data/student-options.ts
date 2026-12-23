export const studentGenderOptions = [
  { value: 'female', label: 'Perempuan' },
  { value: 'male', label: 'Laki-laki' },
] as const

export const studentEducationOptions = [
  ...Array.from({ length: 6 }, (_, index) => ({
    value: `SD Kelas ${index + 1}`,
    label: `SD Kelas ${index + 1}`,
  })),
  ...Array.from({ length: 3 }, (_, index) => ({
    value: `SMP Kelas ${index + 7}`,
    label: `SMP Kelas ${index + 7}`,
  })),
  ...Array.from({ length: 3 }, (_, index) => ({
    value: `SMA Kelas ${index + 10}`,
    label: `SMA Kelas ${index + 10}`,
  })),
]
