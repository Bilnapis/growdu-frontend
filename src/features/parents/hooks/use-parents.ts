import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { studentsQueryKey } from '@/features/students/hooks/use-students'
import {
  deleteParent,
  createParent,
  getLinkedStudents,
  getParent,
  getParents,
  parentsQueryKey,
  updateParent,
  type PageFilters,
  type ParentFilters,
  type ParentSaveInput,
} from '../api/parents-api'

export function useParents(filters: ParentFilters) {
  return useQuery({
    queryKey: [...parentsQueryKey, 'list', filters],
    queryFn: ({ signal }) => getParents(filters, signal),
  })
}

export function useParentsSummary() {
  return useQuery({
    queryKey: [...parentsQueryKey, 'summary'],
    queryFn: async ({ signal }) => {
      const [active, inactive] = await Promise.all([
        getParents({ page: 1, limit: 1, status: 'active' }, signal),
        getParents({ page: 1, limit: 1, status: 'inactive' }, signal),
      ])
      return { active: active.meta.total, inactive: inactive.meta.total }
    },
  })
}

export function useParent(id: string) {
  return useQuery({
    queryKey: [...parentsQueryKey, 'detail', id],
    queryFn: ({ signal }) => getParent(id, signal),
    enabled: Boolean(id),
  })
}

export function useLinkedParentStudents(id: string, filters: PageFilters) {
  return useQuery({
    queryKey: [...parentsQueryKey, 'detail', id, 'students', filters],
    queryFn: ({ signal }) => getLinkedStudents(id, filters, signal),
    enabled: Boolean(id),
  })
}

export function useSaveParent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (
      input:
        | { id: string; data: Partial<ParentSaveInput> }
        | { data: ParentSaveInput },
    ) =>
      'id' in input
        ? updateParent(input.id, input.data)
        : createParent(input.data),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: parentsQueryKey }),
        queryClient.invalidateQueries({ queryKey: studentsQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
      ])
    },
  })
}

export function useDeleteParent() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteParent,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: parentsQueryKey }),
        queryClient.invalidateQueries({ queryKey: studentsQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
      ])
    },
  })
}
