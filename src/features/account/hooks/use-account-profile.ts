import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { currentUserQueryKey } from '@/hooks/use-current-user'
import { staffQueryKey } from '@/features/staff/hooks/use-staff'
import { usersQueryKey } from '@/features/users/hooks/use-users'
import {
  authUserStorageKey,
  getStoredAuthUser,
  type AuthUser,
} from '@/lib/auth-session'
import {
  getAccountProfile,
  updateAccountProfile,
  type AccountProfileInput,
} from '../api/account-profile-api'

const accountProfileQueryKey = ['account-profile'] as const

export function useAccountProfile() {
  const user = getStoredAuthUser()

  return useQuery({
    queryKey: [...accountProfileQueryKey, user?.id],
    queryFn: ({ signal }) => getAccountProfile(user?.role ?? '', signal),
    enabled: Boolean(user),
  })
}

export function useUpdateAccountProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: AccountProfileInput) =>
      updateAccountProfile(getStoredAuthUser()?.role ?? '', input),
    onSuccess: async (profile) => {
      const user = getStoredAuthUser()
      if (!user || user.id !== profile.userId) return

      const userQueryKey = [...currentUserQueryKey, user.id]
      await queryClient.cancelQueries({ queryKey: userQueryKey })
      const updatedUser = {
        ...(queryClient.getQueryData<AuthUser>(userQueryKey) ?? user),
        profileName: profile.name,
        email: profile.email,
      }
      window.localStorage.setItem(
        authUserStorageKey,
        JSON.stringify(updatedUser),
      )
      queryClient.setQueryData([...accountProfileQueryKey, user.id], profile)
      queryClient.setQueryData(userQueryKey, updatedUser)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: staffQueryKey }),
        queryClient.invalidateQueries({ queryKey: usersQueryKey }),
      ])
    },
  })
}
