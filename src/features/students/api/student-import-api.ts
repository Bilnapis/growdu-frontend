import type { EntityStatus, StudentGender } from './students-api'

export type StudentImportRow = {
  row: number
  name: string
  gender: StudentGender
  school: string
  educationLevel: string
  address: string
  phoneNumber: string | null
  status: EntityStatus
}
