import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  deleteTutor,
  createTutor,
  getTutor,
  getTutorFormOptions,
  getTutors,
  getTutorsSummary,
  type TutorFormOptions,
  type TutorInput,
  type TutorsFilters,
  updateTutor,
} from '@/features/tutors/api/tutors-api'

export const tutorsQueryKey = ['tutors'] as const
export const tutorFormOptionsQueryKey = [
  ...tutorsQueryKey,
  'form-options',
] as const

export function useTutorsSummary() {
  return useQuery({
    queryKey: [...tutorsQueryKey, 'summary'],
    queryFn: ({ signal }) => getTutorsSummary(signal),
  })
}

export function useTutors(filters: TutorsFilters) {
  return useQuery({
    queryKey: [...tutorsQueryKey, filters],
    queryFn: ({ signal }) => getTutors(filters, signal),
  })
}

export function useTutorFormOptions() {
  return useQuery<TutorFormOptions>({
    queryKey: tutorFormOptionsQueryKey,
    queryFn: ({ signal }) => getTutorFormOptions(signal),
  })
}

export function useTutor(id: string) {
  return useQuery({
    queryKey: [...tutorsQueryKey, 'detail', id],
    queryFn: ({ signal }) => getTutor(id, signal),
    enabled: Boolean(id),
  })
}

export function useCreateTutor() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createTutor,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: tutorsQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['payroll'] }),
      ])
    },
  })
}

export function useUpdateTutor() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: TutorInput }) =>
      updateTutor(id, input),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: tutorsQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['payroll'] }),
      ])
    },
  })
}

export function useDeleteTutor() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteTutor,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: tutorsQueryKey }),
        queryClient.invalidateQueries({ queryKey: ['study-group-options'] }),
        queryClient.invalidateQueries({ queryKey: ['payroll'] }),
      ])
    },
  })
}
