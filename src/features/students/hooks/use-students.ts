import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { parentsQueryKey } from '@/features/parents/api/parents-api'
import { getActiveStudyGroups } from '@/features/study-groups/api/study-groups-api'
import { useCurrentUser } from '@/hooks/use-current-user'
import { getStoredAuthUser } from '@/lib/auth-session'
import { hasMenuAccess } from '@/lib/menu-access'
import { getStoredSelectedTenantId } from '@/lib/tenant-session'

import {
  deleteStudent,
  createStudentRegistration,
  getStudent,
  getStudentParents,
  getStudents,
  getStudentsSummary,
  getStudentStudyGroups,
  type StudentsFilters,
  type StudentUpdateInput,
  updateStudent,
  type StudentRegistrationUpdateInput,
  updateStudentRegistration,
} from '@/features/students/api/students-api'

export const studentsQueryKey = ['students'] as const

export function useStudentManagementAccess() {
  const user = getStoredAuthUser()
  const currentUser = useCurrentUser()
  const isOwner = user?.role === 'owner'
  const tenantId = isOwner ? getStoredSelectedTenantId(user.id) : user?.tenantId
  const menuUser = isOwner ? user : (currentUser.data ?? null)

  if (!user || !tenantId || !hasMenuAccess(menuUser, 'students')) return null

  return {
    userId: user.id,
    tenantId,
    canSelectInitialGroup: hasMenuAccess(menuUser, 'study-groups'),
  }
}

export function useInitialStudyGroups(enabled: boolean) {
  return useQuery({
    queryKey: ['study-groups', 'initial-enrollment'],
    queryFn: ({ signal }) => getActiveStudyGroups(signal),
    enabled,
  })
}

export function useCreateStudentRegistration() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createStudentRegistration,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: studentsQueryKey }),
        queryClient.invalidateQueries({ queryKey: parentsQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['study-groups'] }),
        queryClient.invalidateQueries({ queryKey: ['study-group-options'] }),
        queryClient.invalidateQueries({ queryKey: ['class-sessions'] }),
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
      ])
    },
  })
}

export function useStudents(filters: StudentsFilters) {
  return useQuery({
    queryKey: [...studentsQueryKey, filters],
    queryFn: ({ signal }) => getStudents(filters, signal),
  })
}

export function useStudentsSummary() {
  return useQuery({
    queryKey: [...studentsQueryKey, 'summary'],
    queryFn: ({ signal }) => getStudentsSummary(signal),
  })
}

export function useStudent(id: string) {
  return useQuery({
    queryKey: [...studentsQueryKey, 'detail', id],
    queryFn: ({ signal }) => getStudent(id, signal),
    enabled: Boolean(id),
  })
}

export function useStudentParents(id: string) {
  return useQuery({
    queryKey: [...studentsQueryKey, 'detail', id, 'parents'],
    queryFn: ({ signal }) => getStudentParents(id, signal),
    enabled: Boolean(id),
  })
}

export function useStudentStudyGroups(id: string) {
  return useQuery({
    queryKey: [...studentsQueryKey, 'detail', id, 'study-groups'],
    queryFn: ({ signal }) => getStudentStudyGroups(id, signal),
    enabled: Boolean(id),
  })
}

export function useUpdateStudent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: StudentUpdateInput }) =>
      updateStudent(id, input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: studentsQueryKey }),
        queryClient.invalidateQueries({ queryKey: parentsQueryKey }),
      ])
    },
  })
}

export function useUpdateStudentRegistration() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string
      input: StudentRegistrationUpdateInput
    }) => updateStudentRegistration(id, input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: studentsQueryKey }),
        queryClient.invalidateQueries({ queryKey: parentsQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
      ])
    },
  })
}

export function useDeleteStudent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteStudent,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: studentsQueryKey }),
        queryClient.invalidateQueries({ queryKey: parentsQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['study-group-options'] }),
        queryClient.invalidateQueries({ queryKey: ['study-groups'] }),
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
      ])
    },
  })
}
