import { useMutation, useQueryClient } from '@tanstack/react-query'

import type { Student } from '@/features/students/api/students-api'
import { authUserStorageKey, getStoredAuthUser } from '@/lib/auth-session'
import { apiRequest } from '@/services/api-client'
import { parentResourceKey, useParentResource, type ParentChild } from './api'

export type ParentProfileInput = {
  name: string
  phoneNumber: string
  contactEmail: string
}

type ParentProfile = ParentProfileInput & {
  id: string
  tenantId: string
  userId: string | null
  status: Student['status']
  createdAt: string
  updatedAt: string
}

export type ParentChildInput = Pick<
  Student,
  'name' | 'gender' | 'educationLevel' | 'school' | 'phoneNumber' | 'address'
>

export function useParentProfile() {
  return useParentResource<ParentProfile>('')
}

export function useUpdateParentProfile() {
  const client = useQueryClient()
  const queryKey = [...parentResourceKey(), '', {}]

  return useMutation({
    mutationFn: (body: ParentProfileInput) =>
      apiRequest<ParentProfile>('/parents/me', { method: 'PATCH', body }),
    onSuccess: async (profile) => {
      await client.cancelQueries({ queryKey })
      const user = getStoredAuthUser()
      if (
        !user ||
        profile.userId !== user.id ||
        profile.tenantId !== user.tenantId
      )
        return

      client.setQueryData(queryKey, profile)
      window.localStorage.setItem(
        authUserStorageKey,
        JSON.stringify({ ...user, profileName: profile.name }),
      )
    },
  })
}

export function useEditableChildren() {
  return useParentResource<ParentChild[]>('students')
}

export function useEditableChild(studentId: string) {
  return useParentResource<ParentChild>(
    `students/${encodeURIComponent(studentId)}`,
  )
}

export function useUpdateParentChild(studentId: string) {
  const client = useQueryClient()
  const queryKey = parentResourceKey()

  return useMutation({
    mutationFn: (body: ParentChildInput) =>
      apiRequest<ParentChild>(
        `/parents/me/students/${encodeURIComponent(studentId)}`,
        {
          method: 'PATCH',
          body,
        },
      ),
    onSuccess: () => client.invalidateQueries({ queryKey }),
  })
}
